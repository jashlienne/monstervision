import React, { useState } from 'react';
import './BookingCalendar.css';

function BookingCalendar() {
  // Mock data - will come from backend later
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlot, setSelectedSlot] = useState(null);

  // Generate dates for the week (Tue-Sat)
  const getWeekDates = () => {
    const dates = [];
    const today = new Date();
    
    // Find the next Tuesday
    let current = new Date(today);
    while (current.getDay() !== 2) { // 2 = Tuesday
      current.setDate(current.getDate() + 1);
    }

    // Generate Tue-Sat (5 days)
    for (let i = 0; i < 5; i++) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return dates;
  };

  const weekDates = getWeekDates();

  // Time slots from 10:00 AM to 5:30 PM (15-minute increments)
  const timeSlots = [
    '10:00 AM', '10:15 AM', '10:30 AM', '10:45 AM',
    '11:00 AM', '11:15 AM', '11:30 AM', '11:45 AM',
    '12:00 PM', '12:15 PM', '12:30 PM', '12:45 PM',
    '1:00 PM', '1:15 PM', '1:30 PM', '1:45 PM',
    '2:00 PM', '2:15 PM', '2:30 PM', '2:45 PM',
    '3:00 PM', '3:15 PM', '3:30 PM', '3:45 PM',
    '4:00 PM', '4:15 PM', '4:30 PM', '4:45 PM',
    '5:00 PM', '5:15 PM', '5:30 PM'
  ];

  // Mock availability data
  const mockAvailability = {
    '10:00 AM': { status: 'available', court: 1, coach: 'Coach Sarah' },
    '10:15 AM': { status: 'available', court: 2, coach: 'Coach Mike' },
    '10:30 AM': { status: 'limited', court: 3, coach: 'Coach John', spots: '2/6' },
    '11:00 AM': { status: 'full', court: 1, coach: 'Coach Sarah' },
    '2:00 PM': { status: 'available', court: 4, coach: 'Coach Emma' },
    '2:30 PM': { status: 'limited', court: 2, coach: 'Coach Mike', spots: '4/6' },
    '3:00 PM': { status: 'available', court: 5, coach: 'Coach Tom' },
    '4:00 PM': { status: 'blocked', court: null, coach: null },
  };

  const getSlotStatus = (time) => {
    return mockAvailability[time] || { status: 'available', court: Math.ceil(Math.random() * 5), coach: 'Coach Available' };
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'available':
        return '#10b981'; // Green
      case 'limited':
        return '#f59e0b'; // Yellow
      case 'full':
        return '#ef4444'; // Red
      case 'blocked':
        return '#6b7280'; // Gray
      default:
        return '#10b981';
    }
  };

  const handleSlotClick = (time, slotData) => {
    if (slotData.status === 'full' || slotData.status === 'blocked') {
      return; // Can't book full or blocked slots
    }
    setSelectedSlot({ time, ...slotData });
  };

  const handleBooking = () => {
    if (!selectedSlot) return;
    
    alert(`Booking confirmed!\n\nDate: ${selectedDate.toDateString()}\nTime: ${selectedSlot.time}\nCourt: ${selectedSlot.court}\nCoach: ${selectedSlot.coach}\n\n(This will connect to backend when MongoDB is ready)`);
    setSelectedSlot(null);
  };

  const formatDate = (date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
  };

  return (
    <div className="booking-calendar">
      <header className="calendar-header">
        <h1>📅 Book Your Session</h1>
        <p>Select a date and time slot to book your tennis session</p>
      </header>

      <div className="calendar-content">
        {/* Date Selector */}
        <div className="date-selector">
          <h2>Select Date</h2>
          <div className="date-pills">
            {weekDates.map((date, index) => (
              <button
                key={index}
                className={`date-pill ${selectedDate.toDateString() === date.toDateString() ? 'active' : ''}`}
                onClick={() => setSelectedDate(date)}
              >
                <span className="date-day">{formatDate(date).split(',')[0]}</span>
                <span className="date-full">{formatDate(date).split(',')[1]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="legend">
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#10b981' }}></span>
            <span>Available</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#f59e0b' }}></span>
            <span>Limited Spots</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#ef4444' }}></span>
            <span>Full</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#6b7280' }}></span>
            <span>Blocked</span>
          </div>
        </div>

        {/* Time Slots Grid */}
        <div className="time-slots-section">
          <h2>Available Time Slots for {formatDate(selectedDate)}</h2>
          <div className="time-slots-grid">
            {timeSlots.map((time, index) => {
              const slotData = getSlotStatus(time);
              const isDisabled = slotData.status === 'full' || slotData.status === 'blocked';
              
              return (
                <div
                  key={index}
                  className={`time-slot ${isDisabled ? 'disabled' : ''} ${selectedSlot?.time === time ? 'selected' : ''}`}
                  style={{ borderColor: getStatusColor(slotData.status) }}
                  onClick={() => handleSlotClick(time, slotData)}
                >
                  <div className="slot-time">{time}</div>
                  <div className="slot-info">
                    {slotData.court && <span className="slot-court">Court {slotData.court}</span>}
                    {slotData.coach && <span className="slot-coach">{slotData.coach}</span>}
                    {slotData.spots && <span className="slot-spots">{slotData.spots}</span>}
                  </div>
                  <div 
                    className="slot-status-indicator" 
                    style={{ backgroundColor: getStatusColor(slotData.status) }}
                  ></div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Booking Confirmation Panel */}
        {selectedSlot && (
          <div className="booking-panel">
            <h3>📋 Booking Summary</h3>
            <div className="booking-details">
              <p><strong>Date:</strong> {formatDate(selectedDate)}</p>
              <p><strong>Time:</strong> {selectedSlot.time}</p>
              <p><strong>Court:</strong> Court {selectedSlot.court}</p>
              <p><strong>Coach:</strong> {selectedSlot.coach}</p>
              <p><strong>Session Type:</strong> Private Lesson</p>
              <p><strong>Duration:</strong> 1 hour</p>
              <p><strong>Price:</strong> RM 80.00</p>
            </div>
            <div className="booking-actions">
              <button className="btn btn-primary" onClick={handleBooking}>
                Confirm Booking
              </button>
              <button className="btn btn-secondary" onClick={() => setSelectedSlot(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BookingCalendar;