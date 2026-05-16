const express = require('express');
const router = express.Router();
const passport = require('passport');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Blog = require('../models/Blog');

// Custom Protection Middlewares
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  req.flash('error_msg', 'Please log in to view this resource');
  res.redirect('/login');
}

function ensureAdmin(req, res, next) {
  if (req.isAuthenticated() && req.user.role === 'admin') return next();
  req.flash('error_msg', 'Unauthorized! Only admins can perform this action.');
  res.redirect('/dashboard');
}

// GET /register
router.get('/register', (req, res) => res.render('register'));

// POST /register
router.post('/register', async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) {
      req.flash('error_msg', 'Email already exists');
      return res.redirect('/register');
    }

    const newUser = new User({ firstName, lastName, email, password, role });
    
    // Hash password before saving
    const salt = await bcrypt.genSalt(10);
    newUser.password = await bcrypt.hash(newUser.password, salt);
    
    await newUser.save();
    req.flash('success_msg', 'You are now registered and can log in');
    res.redirect('/login');
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// GET /login
router.get('/login', (req, res) => res.render('login'));

// POST /login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', {
    successRedirect: '/dashboard',
    failureRedirect: '/login',
    failureFlash: true
  })(req, res, next);
});

// GET /dashboard
router.get('/dashboard', ensureAuthenticated, async (req, res) => {
  try {
    // Populate allows us to fetch the Author's details along with the blog
    const blogs = await Blog.find().populate('author');
    res.render('dashboard', { blogs });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// POST /blogs/add
router.post('/blogs/add', ensureAuthenticated, async (req, res) => {
  const { title, description } = req.body;
  try {
    const newBlog = new Blog({
      title,
      description,
      author: req.user.id
    });
    await newBlog.save();
    req.flash('success_msg', 'Blog created successfully and is pending approval.');
    res.redirect('/dashboard');
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// POST /blogs/edit/:id (Admin only status update)
router.post('/blogs/edit/:id', ensureAdmin, async (req, res) => {
  try {
    await Blog.findByIdAndUpdate(req.params.id, { approveStatus: req.body.approveStatus });
    req.flash('success_msg', 'Blog status updated successfully.');
    res.redirect('/dashboard');
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// POST /blogs/delete/:id (Admin only delete)
router.post('/blogs/delete/:id', ensureAdmin, async (req, res) => {
  try {
    await Blog.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Blog deleted permanently.');
    res.redirect('/dashboard');
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// GET /logout
router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.flash('success_msg', 'You are logged out');
    res.redirect('/login');
  });
});

module.exports = router;