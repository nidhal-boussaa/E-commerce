
const express = require('express');
const router = express.Router();

const db = require('../config/database');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// POST : ajouter une catégorie
router.post('/', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { name } = req.body;
        const cleanName = typeof name === 'string' ? name.trim() : '';

        if (!cleanName) {
            return res.status(400).json({
                message: 'Le nom de la catégorie est obligatoire'
            });
        }

        // Vérifier si la catégorie existe déjà
        const [existing] = await db.query(
            'SELECT id FROM categories WHERE LOWER(name) = LOWER(?)',
            [cleanName]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Cette catégorie existe déjà'
            });
        }

        const [result] = await db.query(
            'INSERT INTO categories (name) VALUES (?)',
            [cleanName]
        );

        res.status(201).json({
            message: 'Catégorie ajoutée avec succès',
            id: result.insertId,
            name: cleanName
        });

    } catch (error) {
        console.error('Erreur ajout catégorie :', error);

        res.status(500).json({
            message: 'Erreur lors de l’ajout de la catégorie'
        });
    }
});


// PUT : modifier une catégorie
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { name } = req.body;
        const cleanName = typeof name === 'string' ? name.trim() : '';

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Identifiant catégorie invalide'
            });
        }

        if (!cleanName) {
            return res.status(400).json({
                message: 'Le nom de la catégorie est obligatoire'
            });
        }

        const [existing] = await db.query(
            'SELECT id FROM categories WHERE id = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: 'Catégorie introuvable'
            });
        }

        const [duplicate] = await db.query(
            'SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?',
            [cleanName, id]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({
                message: 'Cette catégorie existe déjà'
            });
        }

        await db.query(
            'UPDATE categories SET name = ? WHERE id = ?',
            [cleanName, id]
        );

        res.json({
            message: 'Catégorie modifiée avec succès',
            id,
            name: cleanName
        });

    } catch (error) {
        console.error('Erreur modification catégorie :', error);

        res.status(500).json({
            message: 'Erreur lors de la modification de la catégorie'
        });
    }
});


// DELETE : supprimer une catégorie
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Identifiant catégorie invalide'
            });
        }

        const [existing] = await db.query(
            'SELECT id FROM categories WHERE id = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: 'Catégorie introuvable'
            });
        }

        // Vérifier si des produits utilisent cette catégorie
        const [products] = await db.query(
            'SELECT COUNT(*) AS total FROM products WHERE category_id = ?',
            [id]
        );

        if (Number(products[0].total) > 0) {
            return res.status(409).json({
                message: `Suppression impossible : ${products[0].total} produit(s) utilisent cette catégorie`
            });
        }

        await db.query(
            'DELETE FROM categories WHERE id = ?',
            [id]
        );

        res.json({
            message: 'Catégorie supprimée avec succès',
            id
        });

    } catch (error) {
        console.error('Erreur suppression catégorie :', error);

        res.status(500).json({
            message: 'Erreur lors de la suppression de la catégorie'
        });
    }
});

module.exports = router;
