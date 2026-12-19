exports.getRules = async (req, res) => {
  res.json([])
}

exports.createRule = async (req, res) => {
  res.status(501).json({ message: 'Algo rule creation not implemented' })
}
