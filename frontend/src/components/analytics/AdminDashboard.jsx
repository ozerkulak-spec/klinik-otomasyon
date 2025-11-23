import React, { useState, useEffect } from 'react';
import analyticsService from '../../services/analyticsService';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState('thisMonth');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await analyticsService.getAdminDashboard();
      setDashboardData(response.data);
    } catch (err) {
      console.error('Dashboard load error:', err);
      setError('Dashboard verileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('tr-TR').format(num);
  };

  if (loading) {
    return (
      <div className="admin-dashboard">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Dashboard yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard">
        <div className="error-container">
          <p>{error}</p>
          <button onClick={loadDashboardData}>Tekrar Dene</button>
        </div>
      </div>
    );
  }

  const {
    todayIncome,
    monthlyRevenue,
    monthlyPaid,
    monthlySessions,
    pendingPsychologistPayments,
    clientDebt,
    clientDebtSessions,
    monthlyExpenses,
    monthlyProfit,
    roomOccupancy,
    topPsychologist,
    psychologistPerformance,
    dailyChart
  } = dashboardData;

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h1>Yönetici Dashboard</h1>
        <button className="refresh-btn" onClick={loadDashboardData}>
          🔄 Yenile
        </button>
      </div>

      {/* Stat Cards */}
      <div className="stat-cards">
        <div className="stat-card income">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <h3>Bugünkü Gelir</h3>
            <p className="stat-value">{formatCurrency(todayIncome)}</p>
          </div>
        </div>

        <div className="stat-card revenue">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>Aylık Ciro</h3>
            <p className="stat-value">{formatCurrency(monthlyRevenue)}</p>
            <p className="stat-detail">{monthlySessions} seans</p>
          </div>
        </div>

        <div className="stat-card expenses">
          <div className="stat-icon">💸</div>
          <div className="stat-content">
            <h3>Aylık Giderler</h3>
            <p className="stat-value">{formatCurrency(monthlyExpenses)}</p>
          </div>
        </div>

        <div className={`stat-card profit ${monthlyProfit >= 0 ? 'positive' : 'negative'}`}>
          <div className="stat-icon">{monthlyProfit >= 0 ? '📈' : '📉'}</div>
          <div className="stat-content">
            <h3>Aylık Kâr/Zarar</h3>
            <p className="stat-value">{formatCurrency(monthlyProfit)}</p>
          </div>
        </div>

        <div className="stat-card debt-psychologist">
          <div className="stat-icon">👨‍⚕️</div>
          <div className="stat-content">
            <h3>Bekleyen Hakediş</h3>
            <p className="stat-value">{formatCurrency(pendingPsychologistPayments)}</p>
            <p className="stat-detail">Psikologlara borç</p>
          </div>
        </div>

        <div className="stat-card debt-client">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <h3>Danışan Borcu</h3>
            <p className="stat-value">{formatCurrency(clientDebt)}</p>
            <p className="stat-detail">{clientDebtSessions} seans</p>
          </div>
        </div>
      </div>

      {/* Daily Chart */}
      <div className="chart-section">
        <h2>Son 30 Gün - Günlük Kâr/Zarar</h2>
        <div className="daily-chart">
          <div className="chart-bars">
            {dailyChart && dailyChart.map((day, index) => {
              const maxValue = Math.max(...dailyChart.map(d => Math.max(d.income, d.expense)));
              const incomeHeight = (day.income / maxValue) * 100;
              const expenseHeight = (day.expense / maxValue) * 100;

              return (
                <div key={index} className="chart-day" title={`${day.date}\nGelir: ${formatCurrency(day.income)}\nGider: ${formatCurrency(day.expense)}\nKâr: ${formatCurrency(day.profit)}`}>
                  <div className="chart-bars-group">
                    <div className="chart-bar income" style={{ height: `${incomeHeight}%` }}></div>
                    <div className="chart-bar expense" style={{ height: `${expenseHeight}%` }}></div>
                  </div>
                  <div className="chart-date">{day.date.slice(5)}</div>
                </div>
              );
            })}
          </div>
          <div className="chart-legend">
            <div className="legend-item">
              <span className="legend-color income"></span>
              <span>Gelir</span>
            </div>
            <div className="legend-item">
              <span className="legend-color expense"></span>
              <span>Gider</span>
            </div>
          </div>
        </div>
      </div>

      {/* Room Occupancy */}
      <div className="room-occupancy-section">
        <h2>Oda Doluluk Oranları (Bu Ay)</h2>
        <div className="room-cards">
          {roomOccupancy && roomOccupancy.map((room, index) => (
            <div key={index} className="room-card" style={{ borderLeftColor: room.color }}>
              <div className="room-header">
                <h3>{room.room}</h3>
                <span className="room-color-badge" style={{ backgroundColor: room.color }}></span>
              </div>
              <div className="room-stats">
                <p className="room-appointments">{room.totalAppointments} randevu</p>
                <div className="occupancy-bar">
                  <div className="occupancy-fill" style={{ width: `${room.occupancyRate}%`, backgroundColor: room.color }}></div>
                </div>
                <p className="occupancy-rate">%{room.occupancyRate} doluluk</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Psychologist */}
      {topPsychologist && (
        <div className="top-psychologist-section">
          <h2>🏆 Bu Ayın En Yoğun Psikoloğu</h2>
          <div className="top-psychologist-card">
            <div className="psychologist-avatar">
              {topPsychologist.psychologist.firstName.charAt(0)}{topPsychologist.psychologist.lastName.charAt(0)}
            </div>
            <div className="psychologist-info">
              <h3>{topPsychologist.psychologist.firstName} {topPsychologist.psychologist.lastName}</h3>
              <p>{topPsychologist.sessionCount} seans</p>
            </div>
          </div>
        </div>
      )}

      {/* Psychologist Performance Table */}
      <div className="performance-table-section">
        <h2>Psikolog Performans Tablosu (Bu Ay)</h2>
        <div className="table-responsive">
          <table className="performance-table">
            <thead>
              <tr>
                <th>Psikolog</th>
                <th>Seans Sayısı</th>
                <th>Toplam Ciro</th>
                <th>Tahsil Edilen</th>
                <th>Ortalama Fiyat</th>
              </tr>
            </thead>
            <tbody>
              {psychologistPerformance && psychologistPerformance.map((perf, index) => (
                <tr key={index}>
                  <td>
                    <div className="psychologist-cell">
                      <span className="psychologist-avatar-small">
                        {perf.name.split(' ').map(n => n.charAt(0)).join('')}
                      </span>
                      {perf.name}
                    </div>
                  </td>
                  <td className="text-center">{perf.sessionCount}</td>
                  <td className="text-right">{formatCurrency(perf.totalRevenue)}</td>
                  <td className="text-right">{formatCurrency(perf.totalPaid)}</td>
                  <td className="text-right">{formatCurrency(perf.averagePrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
