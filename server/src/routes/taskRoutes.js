const express = require('express');
const auth = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const {
  listTasks,
  getSummary,
  createTask,
  getTask,
  updateTask,
  setTaskStatus,
  deleteTask,
} = require('../controllers/taskController');

const router = express.Router();

router.use(auth);

router.route('/').get(listTasks).post(createTask);
router.get('/summary', getSummary);
router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getTask)
  .patch(updateTask)
  .delete(deleteTask);
router.patch('/:id/status', validateObjectId('id'), setTaskStatus);

module.exports = router;
