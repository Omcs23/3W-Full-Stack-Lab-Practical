const express = require('express');
const mongoose = require('mongoose');
const shortid = require('shortid');

const app = express();
app.use(express.json());


mongoose.connect('mongodb://localhost:27017/urlshortener')
  .catch(err => console.error('MongoDB connection error:', err));

const urlSchema = new mongoose.Schema({
  urlCode: { type: String, unique: true, required: true },
  longUrl: { type: String, required: true },
  shortUrl: { type: String, required: true }
});

const Url = mongoose.model('Url', urlSchema);


function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

app.post('/shorten', async (req, res) => {
  const { longUrl } = req.body;


  if (!longUrl) {
    return res.status(400).json({ error: 'longUrl is required' });
  }

  if (!isValidUrl(longUrl)) {
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  const baseUrl = 'http://localhost:3000';

  try {
    
    let url = await Url.findOne({ longUrl });

    if (url) {
      return res.json(url);
    }

    
    let urlCode = shortid.generate();
    let exists = await Url.findOne({ urlCode });

    while (exists) {
      urlCode = shortid.generate();
      exists = await Url.findOne({ urlCode });
    }

    const shortUrl = `${baseUrl}/${urlCode}`;

    url = new Url({
      longUrl,
      shortUrl,
      urlCode
    });

    await url.save();
    res.json(url);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/:code', async (req, res) => {
  try {
    const url = await Url.findOne({ urlCode: req.params.code });

    if (url) {
      return res.redirect(url.longUrl);
    }
    return res.status(404).json({ error: 'No url found' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});