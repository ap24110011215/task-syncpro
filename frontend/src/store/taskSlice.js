import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { API_URL } from '../config/api';

const TASK_API_URL = `${API_URL}/tasks/`;

// Helper to get auth token
const getConfig = (thunkAPI) => {
  const token = thunkAPI.getState().auth.token;
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

export const getTasks = createAsyncThunk('tasks/getAll', async (_, thunkAPI) => {
  try {
    const response = await axios.get(TASK_API_URL, getConfig(thunkAPI));
    return response.data;
  } catch (error) {
    const message = (error.response && error.response.data && error.response.data.message) || error.message || error.toString();
    return thunkAPI.rejectWithValue(message);
  }
});

export const createTask = createAsyncThunk('tasks/create', async (taskData, thunkAPI) => {
  try {
    const response = await axios.post(TASK_API_URL, taskData, getConfig(thunkAPI));
    return response.data;
  } catch (error) {
    const message = (error.response && error.response.data && error.response.data.message) || error.message || error.toString();
    return thunkAPI.rejectWithValue(message);
  }
});

export const updateTask = createAsyncThunk('tasks/update', async (taskData, thunkAPI) => {
  try {
    const response = await axios.put(TASK_API_URL + taskData._id, taskData, getConfig(thunkAPI));
    return response.data;
  } catch (error) {
    const message = (error.response && error.response.data && error.response.data.message) || error.message || error.toString();
    return thunkAPI.rejectWithValue(message);
  }
});

export const deleteTask = createAsyncThunk('tasks/delete', async (id, thunkAPI) => {
  try {
    await axios.delete(TASK_API_URL + id, getConfig(thunkAPI));
    return id;
  } catch (error) {
    const message = (error.response && error.response.data && error.response.data.message) || error.message || error.toString();
    return thunkAPI.rejectWithValue(message);
  }
});

const initialState = {
  tasks: [],
  isError: false,
  isSuccess: false,
  isLoading: false,
  message: '',
};

export const taskSlice = createSlice({
  name: 'task',
  initialState,
  reducers: {
    resetTasks: (state) => initialState,
    // Socket actions
    taskAddedViaSocket: (state, action) => {
      // Check if we already have it to avoid duplicates
      const exists = state.tasks.find((t) => t._id === action.payload._id);
      if (!exists) {
        state.tasks.push(action.payload);
        // Resorting could be done here or in component. Let's do a simple sort.
        state.tasks.sort((a, b) => {
          if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
          return new Date(a.createdAt) - new Date(b.createdAt);
        });
      }
    },
    taskUpdatedViaSocket: (state, action) => {
      const index = state.tasks.findIndex((t) => t._id === action.payload._id);
      if (index !== -1) {
        state.tasks[index] = action.payload;
        // Resorting
        state.tasks.sort((a, b) => {
          if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
          return new Date(a.createdAt) - new Date(b.createdAt);
        });
      }
    },
    taskDeletedViaSocket: (state, action) => {
      state.tasks = state.tasks.filter((t) => t._id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getTasks.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getTasks.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.tasks = action.payload;
      })
      .addCase(getTasks.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        // Handled by socket ideally, but we can optimistically add it if we want.
        // To avoid duplication with socket, we can just do nothing or replace if needed.
        // The socket will broadcast to everyone including sender. 
        // We'll let the socket handle adding to state to be safe.
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        // Handled by socket
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        // Handled by socket
      });
  },
});

export const { resetTasks, taskAddedViaSocket, taskUpdatedViaSocket, taskDeletedViaSocket } = taskSlice.actions;
export default taskSlice.reducer;
