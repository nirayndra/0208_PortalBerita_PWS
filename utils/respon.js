const sukses = (res, { status = 200, message, data, meta } = {}) => {
  const body = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  if (meta) body.meta = meta;
  res.status(status).json(body);
};

module.exports = { sukses };
