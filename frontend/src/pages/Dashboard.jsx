import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { getTasks, resetTasks, taskAddedViaSocket, taskUpdatedViaSocket, taskDeletedViaSocket } from '../store/taskSlice';
import { logout, reset } from '../store/authSlice';
import TaskForm from '../components/TaskForm';
import TaskItem from '../components/TaskItem';
import Insights from '../components/Insights';
import { FiLogOut } from 'react-icons/fi';

const SOCKET_SERVER_URL = 'http://localhost:5000';

function Dashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);
  const { tasks, isLoading, isError, message } = useSelector((state) => state.tasks);

  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (isError) {
      console.log(message);
    }

    if (!user) {
      navigate('/login');
    } else {
      dispatch(getTasks());
    }

    return () => {
      dispatch(resetTasks());
    };
  }, [user, navigate, isError, message, dispatch]);

  useEffect(() => {
    if (user) {
      const newSocket = io(SOCKET_SERVER_URL);
      setSocket(newSocket);

      newSocket.on('taskCreated', (task) => {
        dispatch(taskAddedViaSocket(task));
      });

      newSocket.on('taskUpdated', (task) => {
        dispatch(taskUpdatedViaSocket(task));
      });

      newSocket.on('taskDeleted', (taskId) => {
        dispatch(taskDeletedViaSocket(taskId));
      });

      return () => newSocket.close();
    }
  }, [user, dispatch]);

  const onLogout = () => {
    dispatch(logout());
    dispatch(reset());
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Navbar */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">MechaFind SaaS</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600 hidden sm:block">Welcome, {user?.name}</span>
            <button
              onClick={onLogout}
              className="flex items-center text-sm font-medium text-red-600 hover:text-red-500 transition-colors bg-red-50 px-3 py-2 rounded-md hover:bg-red-100"
            >
              <FiLogOut className="mr-2" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8">
            <Insights />
            <TaskForm />
          </div>
          <div className="lg:col-span-2">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-6">Your Tasks</h2>
              {tasks.length > 0 ? (
                <div className="space-y-4">
                  {tasks.map((task) => (
                    <TaskItem key={task._id} task={task} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                  <h3 className="text-lg font-medium text-gray-900">No tasks found</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by creating a new task.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
