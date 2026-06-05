// Database Query Controller

const { Client } = require('pg');
const { MongoClient } = require('mongodb');

const executeQuery = async (req, res) => {
  const { dbType, uri, query } = req.body;

  if (!dbType || !uri) {
    return res.status(400).json({ success: false, error: 'Database type and connection URI are required' });
  }

  try {
    if (dbType === 'postgres') {
      const client = new Client({ connectionString: uri });
      await client.connect();
      const startTime = Date.now();
      const result = await client.query(query);
      const executionTime = Date.now() - startTime;
      await client.end();
      
      return res.json({
        success: true,
        data: result.rows,
        rowCount: result.rowCount,
        command: result.command,
        time: executionTime
      });

    } else if (dbType === 'mongodb') {
      // Expect JSON query for MongoDB operation
      let mongoQuery;
      try {
        mongoQuery = typeof query === 'string' ? JSON.parse(query) : query;
      } catch (e) {
        return res.status(400).json({ 
          success: false, 
          error: 'MongoDB query must be a valid JSON object: { "collection": "name", "operation": "find", "filter": {} }' 
        });
      }

      if (!mongoQuery.collection || !mongoQuery.operation) {
        return res.status(400).json({ success: false, error: 'Query JSON must contain "collection" and "operation"' });
      }

      const client = new MongoClient(uri);
      await client.connect();
      const startTime = Date.now();
      const db = client.db();
      const collection = db.collection(mongoQuery.collection);

      let result;
      if (mongoQuery.operation === 'find') {
        result = await collection.find(mongoQuery.filter || {}).limit(100).toArray();
      } else if (mongoQuery.operation === 'findOne') {
        result = await collection.findOne(mongoQuery.filter || {});
      } else if (mongoQuery.operation === 'insertOne') {
        result = await collection.insertOne(mongoQuery.document || {});
      } else if (mongoQuery.operation === 'updateOne') {
        result = await collection.updateOne(mongoQuery.filter || {}, mongoQuery.update || {});
      } else if (mongoQuery.operation === 'deleteOne') {
        result = await collection.deleteOne(mongoQuery.filter || {});
      } else {
        result = { error: 'Unsupported operation. Use find, findOne, insertOne, updateOne, or deleteOne.' };
      }
      
      const executionTime = Date.now() - startTime;
      await client.close();
      return res.json({ 
        success: true, 
        data: result,
        time: executionTime
      });
    } else {
      return res.status(400).json({ success: false, error: 'Unsupported database type' });
    }
  } catch (error) {
    return res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};

module.exports = { executeQuery };
