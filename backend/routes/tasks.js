const express = require('express');
const Task = require('../models/Task');
const auth = require('../middleware/auth');

module.exports = function (io) {
  const router = express.Router();

  // Helper function to calculate priority
  const calculatePriority = (task) => {
    let score = 0;
    const now = new Date();
    const deadline = new Date(task.deadline);
    
    // Status priority
    if (task.status === 'Completed') {
      return -1; // Lowest priority for completed
    }

    const diffTime = deadline - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      score += 100; // Overdue bonus
    } else if (diffDays === 0) {
      score += 50; // Due today
    } else if (diffDays <= 3) {
      score += 20; // Due soon
    } else {
      score += 5; // Due later
    }

    // High priority category bump? We can keep it simple as requested
    return score;
  };

  // @route   GET /api/tasks
  // @desc    Get all tasks for user
  router.get('/', auth, async (req, res) => {
    try {
      let tasks = await Task.find({ user: req.user.id });

      // Update priorities dynamically on fetch
      tasks = tasks.map(task => {
        task.priorityScore = calculatePriority(task);
        return task;
      });

      // Sort: Highest priority first, then oldest first
      tasks.sort((a, b) => {
        if (b.priorityScore !== a.priorityScore) {
          return b.priorityScore - a.priorityScore;
        }
        return new Date(a.createdAt) - new Date(b.createdAt);
      });

      res.json(tasks);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  });

  // @route   POST /api/tasks
  // @desc    Create a task
  router.post('/', auth, async (req, res) => {
    try {
      const { title, description, category, deadline, status } = req.body;

      const newTask = new Task({
        title,
        description,
        category,
        deadline,
        status: status || 'Pending',
        user: req.user.id,
      });

      newTask.priorityScore = calculatePriority(newTask);
      const task = await newTask.save();

      io.emit('taskCreated', task); // Emit socket event
      res.json(task);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  });

  // @route   PUT /api/tasks/:id
  // @desc    Update a task
  router.put('/:id', auth, async (req, res) => {
    try {
      let task = await Task.findById(req.params.id);

      if (!task) return res.status(404).json({ message: 'Task not found' });
      if (task.user.toString() !== req.user.id) {
        return res.status(401).json({ message: 'Not authorized' });
      }

      const updatedData = { ...req.body };
      
      // If deadline changed, recalculate priority
      if (updatedData.deadline || updatedData.status) {
         // Create a temp object to calculate priority
         const tempTask = { ...task._doc, ...updatedData };
         updatedData.priorityScore = calculatePriority(tempTask);
      }

      task = await Task.findByIdAndUpdate(req.params.id, { $set: updatedData }, { new: true });
      
      // Need to re-sort so client knows updated state? 
      // Emitting the updated task is enough, client will re-sort.
      io.emit('taskUpdated', task); // Emit socket event
      
      res.json(task);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  });

  // @route   DELETE /api/tasks/:id
  // @desc    Delete a task
  router.delete('/:id', auth, async (req, res) => {
    try {
      const task = await Task.findById(req.params.id);

      if (!task) return res.status(404).json({ message: 'Task not found' });
      if (task.user.toString() !== req.user.id) {
        return res.status(401).json({ message: 'Not authorized' });
      }

      await task.deleteOne();
      io.emit('taskDeleted', req.params.id); // Emit socket event

      res.json({ message: 'Task removed' });
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  });

  return router;
};
