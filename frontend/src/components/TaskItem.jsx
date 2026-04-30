import { useDispatch } from 'react-redux';
import { updateTask, deleteTask } from '../store/taskSlice';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

function TaskItem({ task }) {
  const dispatch = useDispatch();

  const isHighPriority = task.priorityScore >= 50;
  const isOverdue = task.priorityScore >= 100;
  const isCompleted = task.status === 'Completed';

  const getBorderColor = () => {
    if (isCompleted) return 'border-green-200';
    if (isOverdue) return 'border-red-400 bg-red-50';
    if (isHighPriority) return 'border-orange-300 bg-orange-50';
    return 'border-gray-200';
  };

  const onStatusChange = (e) => {
    dispatch(updateTask({ _id: task._id, status: e.target.value }));
  };

  return (
    <div className={`p-5 rounded-xl shadow-sm border ${getBorderColor()} transition-all hover:shadow-md`}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className={`text-lg font-bold ${isCompleted ? 'text-gray-500 line-through' : 'text-gray-800'}`}>
            {task.title}
          </h3>
          <span className="inline-block px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-md mt-1">
            {task.category}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className={`text-sm font-bold px-2 py-1 rounded-full ${isOverdue ? 'bg-red-100 text-red-700' : isHighPriority ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
            Score: {task.priorityScore}
          </span>
        </div>
      </div>
      
      <p className="text-gray-600 text-sm mb-4">{task.description}</p>
      
      <div className="flex flex-col sm:flex-row justify-between items-center text-sm">
        <div className="text-gray-500 mb-4 sm:mb-0">
          <strong>Deadline:</strong> {dayjs(task.deadline).format('MMM D, YYYY h:mm A')} 
          {!isCompleted && (
             <span className={`ml-2 ${isOverdue ? 'text-red-500 font-medium' : ''}`}>
               ({dayjs(task.deadline).fromNow()})
             </span>
          )}
        </div>
        
        <div className="flex space-x-3 w-full sm:w-auto">
          <select 
            value={task.status} 
            onChange={onStatusChange}
            className="block w-full sm:w-auto pl-3 pr-10 py-1.5 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md bg-white border cursor-pointer"
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <button
            onClick={() => dispatch(deleteTask(task._id))}
            className="px-3 py-1.5 bg-red-100 text-red-600 hover:bg-red-200 hover:text-red-700 rounded-md transition-colors font-medium"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default TaskItem;
