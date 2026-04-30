import { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { API_URL, SOCKET_SERVER_URL } from '../config/api';

const ANALYTICS_API_URL = `${API_URL}/analytics`;

function Insights() {
  const [insights, setInsights] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    completedToday: 0,
    mostActiveCategory: 'None'
  });
  const [isLoading, setIsLoading] = useState(true);
  const { token } = useSelector((state) => state.auth);

  const fetchInsights = async () => {
    try {
      const response = await axios.get(ANALYTICS_API_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInsights(response.data);
      setIsLoading(false);
    } catch (error) {
      console.error("Failed to fetch insights", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchInsights();
    }
  }, [token]);

  // Listen to socket events to refresh insights dynamically without page reload
  useEffect(() => {
    if (token) {
      const socket = io(SOCKET_SERVER_URL);

      const handleUpdate = () => {
        fetchInsights();
      };

      socket.on('taskCreated', handleUpdate);
      socket.on('taskUpdated', handleUpdate);
      socket.on('taskDeleted', handleUpdate);

      return () => {
        socket.close();
      };
    }
  }, [token]);

  if (isLoading) return <div className="animate-pulse bg-gray-200 h-48 rounded-xl"></div>;

  return (
    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-xl shadow-md text-white">
      <h2 className="text-xl font-bold mb-4 opacity-90">Productivity Insights</h2>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm border border-white/20">
          <p className="text-sm opacity-80 mb-1">Total Tasks</p>
          <p className="text-2xl font-bold">{insights.totalTasks}</p>
        </div>
        <div className="bg-white/10 rounded-lg p-3 backdrop-blur-sm border border-white/20">
          <p className="text-sm opacity-80 mb-1">Completed</p>
          <p className="text-2xl font-bold text-green-300">{insights.completedTasks}</p>
        </div>
      </div>
      
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-white/20 pb-2">
          <span className="opacity-80">Pending Tasks</span>
          <span className="font-semibold text-yellow-300">{insights.pendingTasks}</span>
        </div>
        <div className="flex items-center justify-between border-b border-white/20 pb-2">
          <span className="opacity-80">Completed Today</span>
          <span className="font-semibold text-green-300">{insights.completedToday}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="opacity-80">Top Category</span>
          <span className="font-semibold bg-white/20 px-2 py-0.5 rounded text-sm">{insights.mostActiveCategory}</span>
        </div>
      </div>
      
      {insights.completedToday > 0 && (
        <div className="mt-4 pt-3 border-t border-white/20 text-sm text-center font-medium">
          🎉 You completed {insights.completedToday} task{insights.completedToday > 1 ? 's' : ''} today!
        </div>
      )}
    </div>
  );
}

export default Insights;
