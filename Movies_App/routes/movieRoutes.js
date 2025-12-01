const express = require('express');
const router = express.Router();
const Movie = require('../models/Movie');

// Inline middleware
function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

async function requireOwnership(req, res, next) {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).send('Movie not found');
    if (String(movie.createdBy) !== String(req.session.user._id)) return res.status(403).send('Forbidden');
    req.movie = movie;
    next();
  } catch (err) {
    next(err);
  }
}

// Routes
router.get('/', async (req, res) => {
  const movies = await Movie.find().populate('createdBy', 'username');
  res.render('movies/index', { title: 'Movies', movies });
});

router.get('/add', requireLogin, (req, res) => {
  res.render('movies/add', { title: 'Add Movie' });
});

router.post('/add', requireLogin, async (req, res) => {
  const { name, creator, description, year, genres, rating } = req.body;
  const errors = [];
  if (!name) errors.push('Movie title is required');
  if (!creator) errors.push('Creator field is required');
  if (!description) errors.push('Description is required');
  if (!year || isNaN(Number(year))) errors.push('Valid year is required');

  if (errors.length) {
    return res.status(400).render('movies/add', {
      title: 'Add Movie',
      errors,
      form: { name, creator, description, year, genres, rating }
    });
  }

  const genresArray = genres ? genres.split(',').map(g => g.trim()) : [];
  const movie = await Movie.create({
    name,
    creator,
    description,
    year: Number(year),
    genres: genresArray,
    rating: rating ? Number(rating) : undefined,
    createdBy: req.session.user._id
  });

  res.redirect('/movies');
});

router.get('/:id', async (req, res) => {
  const movie = await Movie.findById(req.params.id).populate('createdBy', 'username');
  if (!movie) return res.status(404).send('Movie not found');
  res.render('movies/details', { title: movie.name, movie });
});

// Get Movie (show form)
router.get('/:id/edit', requireLogin, requireOwnership, async (req, res) => {
  res.render('movies/edit', { title: `Edit ${req.movie.name}`, movie: req.movie });
});

// Post Movie (process form)
router.post('/:id/edit', requireLogin, requireOwnership, async (req, res) => {
  const { name, creator, description, year, genres, rating } = req.body;
  const errors = [];
  
  if (!name) errors.push('Movie title is required');
  if (!creator) errors.push('Creator field is required');
  if (!description) errors.push('Description is required');
  if (!year || isNaN(Number(year))) errors.push('Valid year is required');

  if (errors.length) {
    return res.status(400).render('movies/edit', {
      title: `Edit ${req.movie.name}`,
      errors,
      movie: { ...req.movie.toObject(), name, creator, description, year, genres, rating }
    });
  }

  const genresArray = genres ? genres.split(',').map(g => g.trim()) : [];
  
  await Movie.findByIdAndUpdate(req.params.id, {
    name,
    creator,
    description,
    year: Number(year),
    genres: genresArray,
    rating: rating ? Number(rating) : undefined
  });

  res.redirect(`/movies/${req.params.id}`);
});

// Delete Movie
router.post('/:id/delete', requireLogin, requireOwnership, async (req, res) => {
  await Movie.findByIdAndDelete(req.params.id);
  res.redirect('/movies');
});

module.exports = router;