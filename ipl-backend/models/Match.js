import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  meta: mongoose.Schema.Types.Mixed,
  info: mongoose.Schema.Types.Mixed,
  innings: [mongoose.Schema.Types.Mixed]
});

export default mongoose.model('Match', matchSchema);
