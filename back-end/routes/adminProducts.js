
const express = require('express');
const router = express.Router();

const db = require('../config/database');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// GET : récupérer tous les produits (actifs et inactifs)
router.get('/products', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [products] = await db.query(`
            SELECT
                p.id,
                p.name,
                p.description,
                p.price,
                p.stock,
                p.image_url,
                p.is_active,
                p.category_id,
                c.name AS category
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.id DESC
        `);

        res.json(products);

    } catch (error) {
        console.error('Erreur admin products :', error);
        res.status(500).json({
            message: 'Erreur lors du chargement des produits'
        });
    }
});

// PATCH : modifier le stock d'un produit
router.patch('/products/:id/stock', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { stock } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Identifiant produit invalide'
            });
        }

        if (!Number.isInteger(stock) || stock < 0) {
            return res.status(400).json({
                message: 'Le stock doit être un entier supérieur ou égal à 0'
            });
        }

        const [existing] = await db.query(
            'SELECT id FROM products WHERE id = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: 'Produit introuvable'
            });
        }

        await db.query(
            'UPDATE products SET stock = ? WHERE id = ?',
            [stock, id]
        );

        res.json({
            message: 'Stock modifié avec succès',
            id,
            stock
        });

    } catch (error) {
        console.error('Erreur modification stock :', error);
        res.status(500).json({
            message: 'Erreur lors de la modification du stock'
        });
    }
});

// PATCH : activer / désactiver un produit
router.patch('/products/:id/status', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { is_active } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Identifiant produit invalide'
            });
        }

        if (typeof is_active !== 'boolean') {
            return res.status(400).json({
                message: 'is_active doit être true ou false'
            });
        }

        const [existing] = await db.query(
            'SELECT id FROM products WHERE id = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: 'Produit introuvable'
            });
        }

        await db.query(
            'UPDATE products SET is_active = ? WHERE id = ?',
            [is_active ? 1 : 0, id]
        );

        res.json({
            message: is_active
                ? 'Produit activé avec succès'
                : 'Produit désactivé avec succès',
            id,
            is_active
        });

    } catch (error) {
        console.error('Erreur changement statut :', error);
        res.status(500).json({
            message: 'Erreur lors du changement du statut'
        });
    }
});

// DELETE : suppression définitive d'un produit
router.delete('/products/:id/permanent', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'Identifiant produit invalide'
            });
        }

        const [existing] = await db.query(
            'SELECT id, name FROM products WHERE id = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                message: 'Produit introuvable'
            });
        }

        // Vérifier si le produit est utilisé dans une commande
        const [orders] = await db.query(
            'SELECT COUNT(*) AS total FROM order_items WHERE product_id = ?',
            [id]
        );

        if (Number(orders[0].total) > 0) {
            return res.status(409).json({
                message: 'Suppression impossible : ce produit existe dans une ou plusieurs commandes.'
            });
        }

        await db.query(
            'DELETE FROM products WHERE id = ?',
            [id]
        );

        res.json({
            message: 'Produit supprimé définitivement',
            id
        });

    } catch (error) {
        console.error('Erreur suppression définitive :', error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: 'Suppression impossible : ce produit est utilisé par d’autres données.'
            });
        }

        res.status(500).json({
            message: 'Erreur lors de la suppression définitive'
        });
    }
});

module.exports = router;
