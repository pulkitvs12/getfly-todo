const mongoose = require('mongoose');
const Task = require('../models/Task');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { validateTask } = require('../utils/validators');

const UPCOMING_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const SORTS = {
  dueDate: { completed: 1, dueDate: 1, _id: 1 },
  '-dueDate': { completed: 1, dueDate: -1, _id: -1 },
  createdAt: { completed: 1, createdAt: 1, _id: 1 },
  '-createdAt': { completed: 1, createdAt: -1, _id: -1 },
  priority: { completed: 1, priorityRank: -1, dueDate: 1, _id: 1 },
  '-priority': { completed: 1, priorityRank: 1, dueDate: 1, _id: 1 },
  title: { completed: 1, title: 1, _id: 1 },
};

function ownerFilter(req) {
  return { user: req.user._id };
}

function statusFilter(status, now = new Date()) {
  const upcomingEnd = new Date(now.getTime() + UPCOMING_DAYS * DAY_MS);
  switch (status) {
    case 'pending':
      return { completed: false };
    case 'completed':
      return { completed: true };
    case 'overdue':
      return { completed: false, dueDate: { $lt: now } };
    case 'upcoming':
      return { completed: false, dueDate: { $gte: now, $lte: upcomingEnd } };
    case undefined:
    case '':
    case 'all':
      return {};
    default:
      throw new HttpError(400, 'Status must be one of all, pending, completed, overdue or upcoming');
  }
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toTaskJSON(doc) {
  return Task.hydrate(doc).toJSON();
}

async function findOwnedTask(req) {
  const task = await Task.findOne({ _id: req.params.id, ...ownerFilter(req) });
  if (!task) throw new HttpError(404, 'Task not found');
  return task;
}

const listTasks = asyncHandler(async (req, res) => {
  const { status, priority, search, sort = 'dueDate' } = req.query;

  const match = {
    user: new mongoose.Types.ObjectId(req.user._id),
    ...statusFilter(status),
  };

  if (priority && priority !== 'all') {
    if (!Task.PRIORITIES.includes(priority)) {
      throw new HttpError(400, 'Priority must be low, medium or high');
    }
    match.priority = priority;
  }

  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
    match.$or = [{ title: pattern }, { description: pattern }];
  }

  const sortSpec = SORTS[sort];
  if (!sortSpec) throw new HttpError(400, 'Invalid sort option');

  const docs = await Task.aggregate([
    { $match: match },
    {
      $addFields: {
        priorityRank: {
          $switch: {
            branches: [
              { case: { $eq: ['$priority', 'high'] }, then: 3 },
              { case: { $eq: ['$priority', 'medium'] }, then: 2 },
            ],
            default: 1,
          },
        },
      },
    },
    { $sort: sortSpec },
    { $project: { priorityRank: 0 } },
  ]);

  res.json({ tasks: docs.map(toTaskJSON) });
});

const getSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const base = ownerFilter(req);
  const [total, pending, completed, overdue, upcoming] = await Promise.all([
    Task.countDocuments(base),
    Task.countDocuments({ ...base, ...statusFilter('pending', now) }),
    Task.countDocuments({ ...base, ...statusFilter('completed', now) }),
    Task.countDocuments({ ...base, ...statusFilter('overdue', now) }),
    Task.countDocuments({ ...base, ...statusFilter('upcoming', now) }),
  ]);

  res.json({ total, pending, completed, overdue, upcoming, upcomingWindowDays: UPCOMING_DAYS });
});

const createTask = asyncHandler(async (req, res) => {
  const data = validateTask(req.body);
  const task = await Task.create({
    ...data,
    completedAt: data.completed ? new Date() : null,
    user: req.user._id,
  });
  res.status(201).json({ task });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTask(req);
  res.json({ task });
});

const updateTask = asyncHandler(async (req, res) => {
  const data = validateTask(req.body, { partial: true });
  const task = await findOwnedTask(req);

  if (data.completed !== undefined && data.completed !== task.completed) {
    task.completedAt = data.completed ? new Date() : null;
  }

  Object.assign(task, data);
  await task.save();
  res.json({ task });
});

const setTaskStatus = asyncHandler(async (req, res) => {
  if (typeof req.body.completed !== 'boolean') {
    throw new HttpError(400, 'Completed must be true or false');
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, ...ownerFilter(req) },
    { completed: req.body.completed, completedAt: req.body.completed ? new Date() : null },
    { returnDocument: 'after', runValidators: true }
  );

  if (!task) throw new HttpError(404, 'Task not found');
  res.json({ task });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, ...ownerFilter(req) });
  if (!task) throw new HttpError(404, 'Task not found');
  res.status(204).end();
});

module.exports = {
  listTasks,
  getSummary,
  createTask,
  getTask,
  updateTask,
  setTaskStatus,
  deleteTask,
};
