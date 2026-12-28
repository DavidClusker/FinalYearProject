// Import the required modules
const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

// Create the Express application
const app = express();

// Connect to the SQLite database
const db = new DatabaseSync(
    path.join(__dirname, 'plants.db')
);

//This parses JSON requests into Javascript objectives making them avaliable through req.body
// Allow the server to receive JSON data
app.use(express.json({ limit: '100kb' }));

// Serve the frontend files
app.use(express.static(
    path.join(__dirname,'plant-app', 'public')
));

// Create the plants table if it does not exist
db.exec(`
    CREATE TABLE IF NOT EXISTS plants (
        id INTEGER PRIMARY KEY,
        common_name TEXT NOT NULL,
        scientific_name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        history TEXT NOT NULL DEFAULT '',
        uses TEXT NOT NULL DEFAULT '',
        growing_guide TEXT NOT NULL DEFAULT ''
    )
`);

// Define the available plant fields
const fields = [
    'common_name',
    'scientific_name',
    'description',
    'history',
    'uses',
    'growing_guide'
];

// Clean the data received from the user
function values(body) {
    return fields.map(f =>
        typeof body?.[f] === 'string'
            ? body[f].trim()
            : ''
    );
}

// READ - Retrieve and search plants
app.get('/api/plants', (req, res) => {

    const q = '%' + String(req.query.q || '') + '%';

    const plants = db.prepare(`
        SELECT * FROM plants
        WHERE common_name LIKE ?
        OR scientific_name LIKE ?
        ORDER BY common_name
    `).all(q, q);

    res.json(plants);
});

// CREATE - Add a new plant
app.post('/api/plants', (req, res) => {

    const v = values(req.body);

    if (!v[0] || !v[1]) {
        return res.status(400).json({
            error: 'Both names are required.'
        });
    }

    const result = db.prepare(`
        INSERT INTO plants (
            common_name,
            scientific_name,
            description,
            history,
            uses,
            growing_guide
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(...v);

    res.status(201).json({
        id: Number(result.lastInsertRowid)
    });
});

// UPDATE - Edit an existing plant
app.put('/api/plants/:id', (req, res) => {

    const v = values(req.body);

    if (!v[0] || !v[1]) {
        return res.status(400).json({
            error: 'Both names are required.'
        });
    }

    const result = db.prepare(`
        UPDATE plants SET
            common_name = ?,
            scientific_name = ?,
            description = ?,
            history = ?,
            uses = ?,
            growing_guide = ?
        WHERE id = ?
    `).run(...v, req.params.id);

    if (!result.changes) {
        return res.status(404).json({
            error: 'Plant not found.'
        });
    }

    res.json({ ok: true });
});

// DELETE - Remove a plant
app.delete('/api/plants/:id', (req, res) => {

    const result = db.prepare(`
        DELETE FROM plants
        WHERE id = ?
    `).run(req.params.id);

    if (!result.changes) {
        return res.status(404).json({
            error: 'Plant not found.'
        });
    }

    res.json({ ok: true });
});

// Start the local server
app.listen(3000, '127.0.0.1', () => {
    console.log('Open http://localhost:3000');
});