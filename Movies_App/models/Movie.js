const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
  name:       { type: String, required: true },
  description:{ type: String, required: true },
  year:       { type: Number, required: true },
  genres:     [{ type: String }],
  rating:     { type: Number },
  creator:    { type: String, required: true },
  createdBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
});

module.exports = mongoose.model('Movie', movieSchema);