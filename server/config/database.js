const mongoose = require('mongoose')

async function connectDatabase() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.warn('MONGO_URI is not set; database connection skipped')
    return
  }

  await mongoose.connect(uri)
  console.log('MongoDB connected')
}

module.exports = { connectDatabase }
