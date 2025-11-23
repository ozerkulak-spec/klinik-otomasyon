const WorkingHours = require('../models/WorkingHours');
const SpecialDay = require('../models/SpecialDay');
const Appointment = require('../models/Appointment');
const Room = require('../models/Room');

/**
 * Saat string'ini dakikaya çevir (karşılaştırma için)
 * @param {string} time - "10:00" formatında
 * @returns {number} - dakika cinsinden
 */
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Dakikayı saat string'ine çevir
 * @param {number} minutes 
 * @returns {string} - "10:00" formatında
 */
const minutesToTime = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

/**
 * İki zaman aralığı çakışıyor mu?
 * @param {string} start1 
 * @param {string} end1 
 * @param {string} start2 
 * @param {string} end2 
 * @returns {boolean}
 */
const isTimeOverlap = (start1, end1, start2, end2) => {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  
  return s1 < e2 && s2 < e1;
};

/**
 * Belirli bir tarih için psikologun çalışma saatlerini getir
 * @param {ObjectId} psychologistId 
 * @param {Date} date 
 * @returns {Array} - [{startTime, endTime}]
 */
const getPsychologistWorkingHours = async (psychologistId, date) => {
  const dayOfWeek = date.getDay(); // 0=Pazar, 6=Cumartesi
  
  // Önce özel gün kontrolü
  const specialDay = await SpecialDay.findOne({
    psychologist: psychologistId,
    date: {
      $gte: new Date(date.setHours(0, 0, 0, 0)),
      $lt: new Date(date.setHours(23, 59, 59, 999))
    }
  });
  
  // Özel gün varsa ve off ise, çalışmıyor
  if (specialDay && specialDay.type === 'off') {
    return [];
  }
  
  // Özel gün varsa ve custom ise, özel saatlerini kullan
  if (specialDay && specialDay.type === 'custom') {
    return specialDay.customTimeSlots;
  }
  
  // Normal haftalık çalışma saatlerini getir
  const workingHours = await WorkingHours.findOne({
    psychologist: psychologistId,
    isActive: true
  });
  
  if (!workingHours) {
    return [];
  }
  
  const daySchedule = workingHours.weeklySchedule.find(
    schedule => schedule.dayOfWeek === dayOfWeek
  );
  
  return daySchedule ? daySchedule.timeSlots : [];
};

/**
 * Belirli bir tarihte psikoloğun dolu olduğu saatleri getir
 * @param {ObjectId} psychologistId 
 * @param {Date} date 
 * @returns {Array} - [{startTime, endTime}]
 */
const getPsychologistBusySlots = async (psychologistId, date) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  const appointments = await Appointment.find({
    psychologist: psychologistId,
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ['scheduled', 'completed'] } // İptal edilmemiş randevular
  }).select('startTime endTime');
  
  return appointments.map(apt => ({
    startTime: apt.startTime,
    endTime: apt.endTime
  }));
};

/**
 * Belirli bir tarihte odanın dolu olduğu saatleri getir
 * @param {ObjectId} roomId 
 * @param {Date} date 
 * @returns {Array} - [{startTime, endTime}]
 */
const getRoomBusySlots = async (roomId, date) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  const appointments = await Appointment.find({
    room: roomId,
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ['scheduled', 'completed'] }
  }).select('startTime endTime');
  
  return appointments.map(apt => ({
    startTime: apt.startTime,
    endTime: apt.endTime
  }));
};

/**
 * Çalışma saatlerinden dolu slotları çıkararak müsait saatleri bul
 * @param {Array} workingSlots - [{startTime, endTime}]
 * @param {Array} busySlots - [{startTime, endTime}]
 * @param {number} sessionDuration - dakika
 * @returns {Array} - müsait slot başlangıçları ["10:00", "11:00", ...]
 */
const calculateAvailableSlots = (workingSlots, busySlots, sessionDuration = 50) => {
  const availableSlots = [];
  
  workingSlots.forEach(workSlot => {
    let currentTime = timeToMinutes(workSlot.startTime);
    const endTime = timeToMinutes(workSlot.endTime);
    
    while (currentTime + sessionDuration <= endTime) {
      const slotStart = minutesToTime(currentTime);
      const slotEnd = minutesToTime(currentTime + sessionDuration);
      
      // Bu slot dolu mu kontrol et
      const isSlotBusy = busySlots.some(busySlot => 
        isTimeOverlap(slotStart, slotEnd, busySlot.startTime, busySlot.endTime)
      );
      
      if (!isSlotBusy) {
        availableSlots.push(slotStart);
      }
      
      // 10 dakika step (veya session süresinin yarısı)
      currentTime += Math.max(10, Math.floor(sessionDuration / 5));
    }
  });
  
  return availableSlots;
};

/**
 * Belirli bir tarih, oda ve psikolog için müsait saatleri getir
 * @param {ObjectId} psychologistId 
 * @param {ObjectId} roomId 
 * @param {Date} date 
 * @param {number} sessionDuration 
 * @returns {Array} - müsait saatler
 */
const getAvailableTimeSlotsForPsychologistAndRoom = async (
  psychologistId, 
  roomId, 
  date, 
  sessionDuration = 50
) => {
  // 1. Psikolog çalışma saatlerini al
  const workingHours = await getPsychologistWorkingHours(psychologistId, date);
  
  if (workingHours.length === 0) {
    return [];
  }
  
  // 2. Psikolog dolu saatlerini al
  const psychologistBusy = await getPsychologistBusySlots(psychologistId, date);
  
  // 3. Oda dolu saatlerini al
  const roomBusy = await getRoomBusySlots(roomId, date);
  
  // 4. Tüm dolu slotları birleştir
  const allBusySlots = [...psychologistBusy, ...roomBusy];
  
  // 5. Müsait saatleri hesapla
  return calculateAvailableSlots(workingHours, allBusySlots, sessionDuration);
};

/**
 * Belirli bir tarihte tüm odalar için müsaitlik durumunu getir
 * @param {Date} date 
 * @returns {Array} - oda bazlı müsaitlik
 */
const getRoomAvailability = async (date) => {
  const rooms = await Room.find({ isActive: true });
  
  const availability = await Promise.all(
    rooms.map(async (room) => {
      const busySlots = await getRoomBusySlots(room._id, date);
      
      return {
        room: {
          id: room._id,
          name: room.name,
          color: room.color,
          colorCode: room.colorCode
        },
        busySlots,
        hasAvailability: busySlots.length === 0 || busySlots.length < 20 // Basit kontrol
      };
    })
  );
  
  return availability;
};

/**
 * Belirli bir tarih ve oda için yetkili ve müsait psikologları getir
 * @param {ObjectId} roomId 
 * @param {Date} date 
 * @returns {Array} - psikolog listesi
 */
const getAvailablePsychologistsForRoom = async (roomId, date) => {
  // O odaya yetkili psikologları bul
  const workingHours = await WorkingHours.find({
    authorizedRooms: roomId,
    isActive: true
  }).populate('psychologist', 'name email title specialization');
  
  const availablePsychologists = await Promise.all(
    workingHours.map(async (wh) => {
      const psychologist = wh.psychologist;
      
      // O gün çalışıyor mu kontrol et
      const workingSlots = await getPsychologistWorkingHours(psychologist._id, date);
      
      if (workingSlots.length === 0) {
        return null; // Çalışmıyor
      }
      
      // Dolu saatlerini al
      const busySlots = await getPsychologistBusySlots(psychologist._id, date);
      const roomBusySlots = await getRoomBusySlots(roomId, date);
      const allBusy = [...busySlots, ...roomBusySlots];
      
      // Müsait saatleri hesapla
      const availableSlots = calculateAvailableSlots(
        workingSlots, 
        allBusy, 
        wh.defaultSessionDuration
      );
      
      if (availableSlots.length === 0) {
        return null; // Hiç müsait saati yok
      }
      
      return {
        id: psychologist._id,
        name: psychologist.name,
        title: psychologist.title,
        specialization: psychologist.specialization,
        defaultSessionDuration: wh.defaultSessionDuration,
        availableSlots,
        totalAvailableSlots: availableSlots.length
      };
    })
  );
  
  // null olanları filtrele
  return availablePsychologists.filter(p => p !== null);
};

module.exports = {
  timeToMinutes,
  minutesToTime,
  isTimeOverlap,
  getPsychologistWorkingHours,
  getPsychologistBusySlots,
  getRoomBusySlots,
  calculateAvailableSlots,
  getAvailableTimeSlotsForPsychologistAndRoom,
  getRoomAvailability,
  getAvailablePsychologistsForRoom
};
