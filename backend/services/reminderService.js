const reminderRepository = require('../repositories/reminderRepository');
const userPlantRepository = require('../repositories/userPlantRepository');

const VALID_REMINDER_TYPES = ['watering', 'weather_watering'];

function validateId(id, label = 'hatırlatıcı ID') {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error(`Geçersiz ${label} değeri.`);
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

function extractUserId(user) {
  const rawId = user?.id ?? user?.userId ?? user?.sub;
  const numericId = Number(rawId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Kimlik doğrulama bilgisi geçersiz.');
    err.statusCode = 401;
    throw err;
  }
  return numericId;
}

async function assertPlantOwnership(userPlantId, currentUser) {
  if (!currentUser || currentUser.role === 'admin') {
    return;
  }

  const authUserId = extractUserId(currentUser);
  const ownerId = await userPlantRepository.findUserPlantOwnerId(userPlantId);

  if (ownerId === null) {
    const err = new Error('Belirtilen kullanıcı bitkisi bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  if (ownerId !== authUserId) {
    const err = new Error('Bu bitkiye ait hatırlatıcılara erişim veya işlem yapma yetkiniz bulunmuyor.');
    err.statusCode = 403;
    throw err;
  }
}

async function getAllReminders(currentUser = null) {
  const reminders = await reminderRepository.findAllReminders();
  if (!currentUser || currentUser.role === 'admin') {
    return reminders;
  }

  const authUserId = extractUserId(currentUser);
  const ownedPlantIds = new Set(await userPlantRepository.findUserPlantIdsByUserId(authUserId));
  return reminders.filter((item) => ownedPlantIds.has(Number(item.user_plant_id)));
}

async function getReminderById(id, currentUser = null) {
  const numericId = validateId(id);
  const reminder = await reminderRepository.findReminderById(numericId);
  if (!reminder) {
    const err = new Error('Hatırlatıcı kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  await assertPlantOwnership(Number(reminder.user_plant_id), currentUser);
  return reminder;
}

async function addReminder(payload, currentUser = null) {
  const userPlantId = Number(payload.user_plant_id);
  const reminderType =
    typeof payload.reminder_type === 'string' && payload.reminder_type.trim()
      ? payload.reminder_type.trim()
      : 'watering';
  const remindDate = typeof payload.remind_date === 'string' ? payload.remind_date.trim() : '';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';

  if (!Number.isInteger(userPlantId) || userPlantId <= 0) {
    const err = new Error('Geçerli bir user_plant_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!VALID_REMINDER_TYPES.includes(reminderType)) {
    const err = new Error(
      `Geçersiz hatırlatıcı tipi (reminder_type). İzin verilen değerler: ${VALID_REMINDER_TYPES.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  if (!remindDate) {
    const err = new Error('Hatırlatma tarihi (remind_date) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!message) {
    const err = new Error('Hatırlatma mesajı (message) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  await assertPlantOwnership(userPlantId, currentUser);

  try {
    return await reminderRepository.createReminder({
      user_plant_id: userPlantId,
      reminder_type: reminderType,
      remind_date: remindDate,
      message,
    });
  } catch (dbErr) {
    if (dbErr.code === '23505') {
      const err = new Error('Bu bitki, tip ve tarih için zaten bir hatırlatıcı mevcut.');
      err.statusCode = 409;
      throw err;
    }
    throw dbErr;
  }
}

async function markAsSent(id, currentUser = null) {
  const numericId = validateId(id);
  const reminder = await reminderRepository.findReminderById(numericId);
  if (!reminder) {
    const err = new Error('Hatırlatıcı kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  await assertPlantOwnership(Number(reminder.user_plant_id), currentUser);

  const updated = await reminderRepository.markReminderAsSent(numericId);
  if (!updated) {
    const err = new Error('Hatırlatıcı kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return updated;
}

module.exports = {
  getAllReminders,
  getReminderById,
  addReminder,
  markAsSent,
};