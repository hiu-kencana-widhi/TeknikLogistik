import React, { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function EventPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await api.get('/events');
        setEvents(response.data?.data || []);
      } catch (error) {
        console.error('Error fetching events:', error);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  return (
    <div className="bg-cream min-h-screen pt-12 pb-12 px-6 font-poppins">
      <div className="max-w-4xl mx-auto space-y-10">
        
        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="text-4xl font-montserrat font-bold text-forest-green">Agenda Kegiatan</h1>
          <div className="w-16 h-1 bg-sage-green mx-auto rounded-full"></div>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Ikuti berbagai macam pelatihan, seminar logistik, kunjungan industri, dan agenda akademis yang diselenggarakan oleh program studi Teknik Logistik.
          </p>
        </div>

        {/* Events Timeline */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-48 animate-pulse shadow-soft" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-soft">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-400 font-medium text-sm">Belum ada agenda kegiatan mendatang.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {events.map((event) => {
              const startDate = new Date(event.start_datetime);
              const endDate = new Date(event.end_datetime);
              return (
                <div key={event.id} className="bg-white rounded-2xl shadow-soft overflow-hidden flex flex-col md:flex-row hover-lift transition-all duration-300">
                  
                  {/* Event Poster/Banner */}
                  {event.poster_path ? (
                    <div className="md:w-1/3 aspect-video md:aspect-auto md:h-full relative overflow-hidden group">
                      <img 
                        src={event.poster_path} 
                        alt={event.title} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="md:w-1/3 aspect-video md:aspect-auto bg-sage-green/5 flex items-center justify-center text-sage-green p-8">
                      <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h14a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}

                  {/* Event Details */}
                  <div className="p-6 md:p-8 flex flex-col justify-between flex-grow md:w-2/3 space-y-4 bg-white">
                    <div className="space-y-3">
                      {/* DateTime and Location Row */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-gray-400 font-mono font-semibold">
                        <span className="flex items-center gap-1.5 text-sage-green">
                          <i className="bi bi-calendar-event text-sm"></i>
                          {startDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <i className="bi bi-clock text-sm"></i>
                          {startDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} - {endDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                        </span>
                        <span className="flex items-center gap-1.5">
                          <i className="bi bi-geo-alt text-sm"></i>
                          {event.location}
                        </span>
                      </div>

                      <h3 className="text-xl font-montserrat font-bold text-forest-green leading-snug">
                        {event.title}
                      </h3>
                      <p className="text-xs text-gray-500 leading-relaxed font-light">
                        {event.description}
                      </p>
                    </div>

                    <div className="pt-2">
                      <span className={`inline-block px-3 py-1 text-[10px] font-bold uppercase rounded-full tracking-wider ${
                        startDate > new Date() ? 'bg-mint-green/20 text-forest-green border border-mint-green/10' : 'bg-gray-200 text-gray-500'
                      }`}>
                        {startDate > new Date() ? 'Mendatang' : 'Selesai'}
                      </span>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
