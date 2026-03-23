const axios = require('axios');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
const fs = require('fs');
const path = require('path');

const cache = new NodeCache({ stdTTL: 600 });

async function scrapeCommitStrip(pages = 5) {
  const baseUrl = 'https://www.commitstrip.com/en/page/';
  
  for (let page = 1; page <= pages; page++) {
    const url = `${baseUrl}${page}`;
    let html = cache.get(url);

    if (!html) {
      console.log(`Fetching page: ${url}`);
      try {
        const res = await axios.get(url);
        html = res.data;
        cache.set(url, html);
        await delay(1500); // немного больше задержка
      } catch (err) {
        console.log(`Error: ${err.message}`);
        continue;
      }
    } else {
      console.log(`Cache used: ${url}`);
    }

    const $ = cheerio.load(html);

    $('article img').each(async (i, el) => {
      let imgUrl = $(el).attr('src');

      if (imgUrl && !imgUrl.startsWith('http')) {
        imgUrl = 'https:' + imgUrl;
      }

      if (imgUrl) {
        const fileName = path.basename(imgUrl);
        const filePath = path.join(__dirname, 'downloads', fileName);

        if (!fs.existsSync(filePath)) {
          try {
            const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer' });
            fs.writeFileSync(filePath, imgRes.data);
            console.log(`Saved: ${fileName}`);
          } catch (err) {
            console.log(`Error saving image: ${err.message}`);
          }
        }
      }
    });
  }
}

scrapeCommitStrip(5);