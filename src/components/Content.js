import React, { useState, useEffect } from "react";
import PriorityCards from "./PriorityCards";
import { liveData, automatedData } from "../data/data";
import io from "socket.io-client";

const Content = () => {
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001';
  const [automated, setautomated] = useState(true);
  const [activeTab, setActiveTab] = useState('active');
  const [selectedCard, setSelectedCard] = useState("efnwhfwhn1");
  const [data, setData] = useState(liveData);
  const [priorityCard, setpriorityCard] = useState(automatedData);
  const [liveCallData, setLiveCallData] = useState([]);
  const [resolvedCards, setResolvedCards] = useState([]);
  const labels = ["Incoming", 1, 2, 3, 4, 5];

  // Socket.IO connection for real-time call updates
  useEffect(() => {
    const socket = io(BACKEND_URL);

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });
    
    // Load existing calls from database on mount
    const normalizeCall = (call) => ({
      ...call,
      priority: call.priority !== undefined ? Number(call.priority) : 0,
      inProgress: call.inProgress === true || call.inProgress === 1,
      createdAt: call.createdAt || call.created_at || null,
      summary: call.summary || call.call_summary || null
    });

    const loadCalls = async () => {
      try {
        const [activeRes, resolvedRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/calls`),
          fetch(`${BACKEND_URL}/api/calls/resolved`)
        ]);

        const activeCalls = await activeRes.json();
        const resolvedPayload = await resolvedRes.json();

        const normalizedActive = (Array.isArray(activeCalls) ? activeCalls : []).map(normalizeCall);
        const normalizedResolved = (resolvedPayload?.data || []).map(normalizeCall);

        setpriorityCard(normalizedActive);
        setResolvedCards(normalizedResolved);
      } catch (err) {
        console.error('Error loading calls:', err);
      }
    };
    
    loadCalls();
    
    socket.on('call progress event', (callData) => {
      console.log('Live call update received:', callData);
      
      // Only process if we have a valid call ID
      if (!callData || !callData.id) {
        console.log('Invalid call data, skipping update');
        return;
      }
      
      // Update priority cards with new data
      const normalized = normalizeCall(callData);

      if (normalized.status === 'resolved' || !normalized.inProgress) {
        setpriorityCard(prev => prev.filter(call => call.id !== normalized.id));
        setResolvedCards(prev => {
          const existingIdx = prev.findIndex(call => call.id === normalized.id);
          if (existingIdx !== -1) {
            const updated = [...prev];
            updated[existingIdx] = { ...updated[existingIdx], ...normalized, status: 'resolved' };
            return updated;
          }
          return [{ ...normalized, status: 'resolved' }, ...prev];
        });
        return;
      }

      setpriorityCard(prev => {
        const existingIndex = prev.findIndex(call => call.id === callData.id);
        
        if (existingIndex !== -1) {
          // Update existing call
          console.log('Updating existing call at index', existingIndex);
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            ...normalized,
            status: normalized.status || updated[existingIndex].status,
            priority: normalized.priority,
            createdAt: normalized.createdAt || updated[existingIndex].createdAt,
            summary: normalized.summary || updated[existingIndex].summary || null
          };
          return updated;
        } else {
          return [...prev, {
            ...normalized,
            name: normalized.name || 'Unknown Caller',
            number: normalized.number || 'Unknown',
            emergency: normalized.emergency || 'Unknown Emergency',
            location: normalized.location || 'Unknown Location',
            status: normalized.status || 'open',
            transcript: normalized.transcript || ''
          }];
        }
      });
    });
    
    // Handle call resolved event
    socket.on('call resolved', (data) => {
      console.log('Call resolved:', data.id);
      const normalized = normalizeCall(data);
      setpriorityCard(prev => prev.filter(call => call.id !== data.id));
      setResolvedCards(prev => {
        const existingIdx = prev.findIndex(call => call.id === normalized.id);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = { ...updated[existingIdx], ...normalized, status: 'resolved' };
          return updated;
        }
        return [{ ...normalized, status: 'resolved' }, ...prev];
      });
    });

    return () => {
      console.log('Disconnecting socket');
      socket.off('connect');
      socket.off('connect_error');
      socket.off('call progress event');
      socket.off('call resolved');
      socket.disconnect();
    };
  }, [BACKEND_URL]);

  const updateLabel = (e) => {
    let theCards = [];
    const currentData = automated ? priorityCard : [...data, ...liveCallData];

    currentData.forEach((card) => {
      if (card.id === selectedCard) {
        theCards.push({
          ...card,
          priority: parseInt(e.target.value),
        });
      } else {
        theCards.push(card);
      }
    });
    
    if (automated) {
      setpriorityCard(theCards);
    } else {
      const staticData = theCards.filter(card => !card.inProgress && !liveCallData.find(live => live.id === card.id));
      const liveData = theCards.filter(card => liveCallData.find(live => live.id === card.id));
      setData(staticData);
      setLiveCallData(liveData);
    }
  };

  const handleResolve = async (cardId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/calls/${cardId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Failed to resolve call');
      }

      const resolved = priorityCard.find(card => card.id === cardId);
      if (resolved) {
        setResolvedCards(prev => [{ ...resolved, status: 'resolved', inProgress: false }, ...prev]);
      }
      setpriorityCard(prev => prev.filter(card => card.id !== cardId));
      setSelectedCard(false);
    } catch (error) {
      console.error('Error resolving call:', error);
    }
  };

  return (
    <div className="py-6" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="flex flex-wrap items-center gap-3">
          <div
            onClick={() => setautomated(true)}
            className={`w-36 bg-white text-red-600 border border-gray-300 items-center justify-center flex h-10 rounded-l-lg ${
              automated && `text-white bg-red-600 border-red-600`
            }`}
            style={{ 
              fontWeight: '700',
              fontSize: '0.95rem',
              letterSpacing: '0.5px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: automated ? '0 4px 15px rgba(255, 51, 51, 0.3)' : 'none'
            }}
          >
            <h3>Automated</h3>
          </div>
          <div
            onClick={() => setautomated(false)}
            className={`w-36 items-center justify-center border-gray-300 border flex h-10 rounded-r-lg ${
              !automated && `text-white bg-red-600 border-red-600`
            } bg-white text-red-600`}
            style={{ 
              fontWeight: '700',
              fontSize: '0.95rem',
              letterSpacing: '0.5px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: !automated ? '0 4px 15px rgba(255, 51, 51, 0.3)' : 'none'
            }}
          >
            <h3>Live Attended</h3>
          </div>
        <div className="ml-auto flex items-center gap-3">
          <button
            className={`rounded-md px-4 py-2 text-sm font-semibold ${activeTab === 'active' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-300'}`}
            onClick={() => setActiveTab('active')}
          >
            Active
          </button>
          <button
            className={`rounded-md px-4 py-2 text-sm font-semibold ${activeTab === 'resolved' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-300'}`}
            onClick={() => setActiveTab('resolved')}
          >
            Resolved
          </button>
        </div>
      </div>

      {activeTab === 'active' && (
        <div className="py-6 grid grid-flow-col auto-cols-[360px] gap-4 w-full overflow-x-auto">
          {(automated ? labels : labels).map((label) => (
              <PriorityCards
                key={label}
                priority={label}
                priorityCard={automated ? priorityCard : [...data, ...liveCallData]}
                updateLabel={updateLabel}
                selectedCard={selectedCard}
                setSelectedCard={setSelectedCard}
                onResolve={handleResolve}
              />
          ))}
        </div>
      )}

      {activeTab === 'resolved' && (
        <div className="py-6 space-y-3">
          {resolvedCards.length === 0 ? (
            <div className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-600">
              No resolved cases yet.
            </div>
          ) : (
            resolvedCards.map(card => (
              <div key={`resolved-list-${card.id}`} className="rounded-xl border border-slate-300 bg-white px-4 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-bold text-slate-900">{card.name || 'Unknown Caller'}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{card.number || 'Unknown'}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{card.emergency || 'Unknown emergency'}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{card.location || 'Unknown location'}</span>
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  {card.createdAt ? new Date(card.createdAt).toLocaleString() : ''}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Content;
