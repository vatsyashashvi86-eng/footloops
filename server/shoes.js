// 24 demo shoes from 5 brands. Prices are in Indian Rupees.
// Stock per size is listed for UK [6, 7, 8, 9, 10, 11]; a few sizes are 0 on purpose
// so you can demo the "out of stock" rule.

const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`;

const s = (arr) => [6, 7, 8, 9, 10, 11].map((size, i) => ({ size, stock: arr[i] }));

module.exports = [
  // ---------------- Nike ----------------
  {
    name: 'Air Zoom Pegasus 41', brand: 'Nike', category: 'running', price: 11895, mrp: 12995, color: 'University Red',
    image: img('1542291026-7eec264c27ff'), sizes: s([4, 6, 8, 10, 6, 3]),
    description: 'A trusted everyday trainer with springy Zoom Air units under the forefoot and heel. The breathable mesh upper and plush collar keep long runs comfortable, while the waffle-inspired outsole grips on wet and dry roads.',
    features: ['Twin Zoom Air units', 'Breathable engineered mesh', 'Waffle-inspired rubber outsole'],
  },
  {
    name: 'Air Max 90', brand: 'Nike', category: 'casual', price: 12795, color: 'White / Black',
    image: img('1600185365483-26d7a4cc7519'), sizes: s([3, 5, 7, 0, 5, 2]),
    description: 'The icon that started a movement. Visible Max Air cushioning in the heel, a waffle outsole and classic layered overlays give the Air Max 90 the comfort and street-ready style that has lasted for decades.',
    features: ['Visible Max Air heel unit', 'Leather and textile upper', 'Classic waffle outsole'],
  },
  {
    name: 'Revolution 7', brand: 'Nike', category: 'running', price: 3995, mrp: 4495, color: 'Black / White',
    image: img('1608231387042-66d1773070a5'), sizes: s([8, 10, 12, 12, 9, 6]),
    description: 'An affordable, lightweight running shoe for new runners and daily walks. Soft foam cushioning, a breathable knit upper and a durable rubber outsole make every mile feel easy.',
    features: ['Soft foam midsole', 'Lightweight knit upper', 'Budget-friendly daily trainer'],
  },
  {
    name: 'Court Vision Low', brand: 'Nike', category: 'casual', price: 5695, color: 'White / Navy',
    image: img('1595950653106-6c9ebd614d3a'), sizes: s([5, 7, 9, 9, 6, 4]),
    description: 'Inspired by 80s basketball, the Court Vision Low brings crisp leather overlays and a cushioned collar to your everyday rotation. Easy to style with anything in your wardrobe.',
    features: ['Retro basketball styling', 'Synthetic leather upper', 'Padded low-cut collar'],
  },
  {
    name: 'Air Jordan 1 Mid', brand: 'Nike', category: 'basketball', price: 11495, color: 'Chicago Red',
    image: img('1584735175315-9d5df23860e6'), sizes: s([2, 4, 5, 3, 4, 1]),
    description: 'A legend on and off the court. Premium leather, Air cushioning in the heel and the unmistakable Wings logo make the AJ1 Mid a must-have for collectors and hoopers alike.',
    features: ['Encapsulated Air heel', 'Premium leather upper', 'Iconic Wings logo'],
  },
  // ---------------- Adidas ----------------
  {
    name: 'Ultraboost Light', brand: 'Adidas', category: 'running', price: 16999, mrp: 18999, color: 'Cloud White',
    image: img('1587563871167-1ee9c731aefb'), sizes: s([3, 6, 8, 9, 7, 4]),
    description: 'The lightest Ultraboost ever. Light BOOST foam returns energy with every stride, the Primeknit upper hugs your foot, and the Continental rubber outsole grips in all weather.',
    features: ['Light BOOST energy return', 'Adaptive Primeknit+ upper', 'Continental rubber outsole'],
  },
  {
    name: 'Samba OG', brand: 'Adidas', category: 'casual', price: 10999, color: 'White / Black / Gum',
    image: img('1520256862855-398228c41684'), sizes: s([4, 6, 0, 5, 6, 3]),
    description: 'Born on the football pitch, now a streetwear staple. Soft leather, a suede T-toe overlay and the classic gum sole give the Samba OG its timeless, low-profile look.',
    features: ['Soft full-grain leather', 'Suede T-toe overlay', 'Classic gum rubber sole'],
  },
  {
    name: 'Duramo SL', brand: 'Adidas', category: 'running', price: 4599, mrp: 5299, color: 'Core Black',
    image: img('1588361861040-ac9b1018f6d5'), sizes: s([9, 10, 12, 11, 10, 7]),
    description: 'A versatile, everyday running shoe with lightweight cushioning and a breathable mesh upper. Great for gym sessions, short runs and all-day wear.',
    features: ['Lightstrike cushioning', 'Breathable mesh upper', 'Durable rubber outsole'],
  },
  {
    name: 'Stan Smith', brand: 'Adidas', category: 'casual', price: 8999, color: 'White / Green',
    image: img('1549298916-b41d501d3772'), sizes: s([6, 8, 9, 10, 7, 5]),
    description: 'Clean, minimal and instantly recognisable. The Stan Smith pairs a smooth leather upper with perforated 3-Stripes and a green heel tab, a tennis classic made for every day.',
    features: ['Smooth leather upper', 'Perforated 3-Stripes', 'Iconic green heel tab'],
  },
  {
    name: 'Dame 8', brand: 'Adidas', category: 'basketball', price: 9999, color: 'Team Navy',
    image: img('1579338559194-a162d19bf842'), sizes: s([3, 5, 6, 6, 4, 2]),
    description: 'Built for quick, shifty guards. Bounce Pro cushioning gives a fast, responsive feel, while the supportive upper and herringbone outsole keep you locked in on every cut.',
    features: ['Bounce Pro cushioning', 'Supportive textile upper', 'Herringbone traction'],
  },
  // ---------------- Puma ----------------
  {
    name: 'Velocity Nitro 3', brand: 'Puma', category: 'running', price: 11999, mrp: 13999, color: 'Fire Orchid',
    image: img('1608667508764-33cf0726b13a'), sizes: s([4, 6, 7, 8, 6, 3]),
    description: 'Nitrogen-infused NITRO foam delivers soft, bouncy cushioning that never feels heavy. PUMAGRIP rubber gives sure-footed traction on roads, making it a perfect long-run partner.',
    features: ['NITRO foam cushioning', 'PUMAGRIP rubber outsole', 'Engineered mesh upper'],
  },
  {
    name: 'Suede Classic XXI', brand: 'Puma', category: 'casual', price: 6999, color: 'Peacoat Blue',
    image: img('1603808033192-082d6919d3e1'), sizes: s([5, 6, 7, 7, 0, 3]),
    description: 'A true original since 1968. Soft suede, the signature Formstrip and a grippy rubber sole keep the Suede Classic as fresh today as it was on the streets of New York.',
    features: ['Premium suede upper', 'Signature Formstrip', 'Rubber cupsole'],
  },
  {
    name: 'Softride Pro', brand: 'Puma', category: 'running', price: 4499, mrp: 5999, color: 'Black / Silver',
    image: img('1556906781-9a412961c28c'), sizes: s([8, 9, 10, 10, 8, 6]),
    description: 'Step-in comfort for daily runs and long days. SOFTRIDE foam cushions every step, and the lightweight knit upper keeps your feet cool and supported.',
    features: ['SOFTRIDE comfort foam', 'Lightweight knit upper', 'Ideal for daily training'],
  },
  {
    name: 'MB.03', brand: 'Puma', category: 'basketball', price: 12999, color: 'Toxic Green',
    image: img('1597045566677-8cf032ed6634'), sizes: s([2, 3, 4, 4, 3, 1]),
    description: "LaMelo Ball's bold signature shoe. NITRO foam gives explosive response, the wide base adds stability, and the out-of-this-world colours make sure you stand out on court.",
    features: ['NITRO foam for bounce', 'Wide, stable base', 'Rubber traction outsole'],
  },
  {
    name: 'RS-X Efekt', brand: 'Puma', category: 'casual', price: 8999, mrp: 9999, color: 'White / Grey',
    image: img('1606107557195-0e29a4b5b4aa'), sizes: s([4, 5, 6, 6, 5, 2]),
    description: 'Chunky, bold and built for comfort. The RS-X Efekt layers mesh, leather and suede over a running-inspired cushioned sole for a statement retro look.',
    features: ['Running System cushioning', 'Mixed-material upper', 'Chunky retro silhouette'],
  },
  // ---------------- New Balance ----------------
  {
    name: 'Fresh Foam X 1080v13', brand: 'New Balance', category: 'running', price: 16999, color: 'Black / Blue',
    image: img('1539185441755-769473a23570'), sizes: s([3, 5, 6, 7, 5, 3]),
    description: 'Maximum cushioning for maximum miles. Fresh Foam X gives a plush yet stable ride, and the Hypoknit upper adds stretch and support exactly where you need it.',
    features: ['Fresh Foam X midsole', 'Hypoknit upper', 'Plush, stable ride'],
  },
  {
    name: '574 Core', brand: 'New Balance', category: 'casual', price: 7999, color: 'Grey / White',
    image: img('1491553895911-0055eca6402d'), sizes: s([5, 7, 8, 8, 6, 4]),
    description: 'The most New Balance shoe ever. A suede and mesh upper sits on ENCAP cushioning for all-day support and a classic look that goes with everything.',
    features: ['ENCAP midsole support', 'Suede and mesh upper', 'Timeless 574 shape'],
  },
  {
    name: '550', brand: 'New Balance', category: 'basketball', price: 10999, color: 'White / Green',
    image: img('1600269452121-4f2416e55c28'), sizes: s([3, 4, 6, 5, 4, 0]),
    description: 'A 1989 hoops classic brought back. Clean leather, a padded collar and a durable rubber cupsole make the 550 just as good for the court as it is for the city.',
    features: ['Leather upper', 'Padded high-wrap collar', 'Rubber cupsole'],
  },
  {
    name: 'FuelCell Rebel v4', brand: 'New Balance', category: 'running', price: 13999, mrp: 14999, color: 'Neon Dragonfly',
    image: img('1551107696-a4b0c5a0d9a2'), sizes: s([4, 5, 7, 7, 6, 3]),
    description: 'Fast, light and fun. FuelCell foam gives a propulsive, bouncy feel for tempo runs and race day, wrapped in a breathable, featherweight upper.',
    features: ['FuelCell propulsive foam', 'Featherweight upper', 'Great for speed sessions'],
  },
  {
    name: 'Fresh Foam Arishi v4', brand: 'New Balance', category: 'running', price: 5999, mrp: 6999, color: 'Navy',
    image: img('1460353581641-37baddab0fa2'), sizes: s([7, 8, 9, 10, 8, 5]),
    description: 'Comfortable cushioning at a great price. Fresh Foam softens every landing, while the breathable mesh upper keeps things light for runs, walks and gym days.',
    features: ['Fresh Foam cushioning', 'Breathable mesh', 'Excellent value'],
  },
  // ---------------- ASICS ----------------
  {
    name: 'Gel-Kayano 31', brand: 'ASICS', category: 'running', price: 15999, color: 'Black / Electric Blue',
    image: img('1514989940723-e8e51635b782'), sizes: s([3, 5, 6, 7, 5, 2]),
    description: 'The benchmark for stability. 4D Guidance System and PureGEL technology keep your stride smooth and supported, especially on long runs when your form starts to tire.',
    features: ['4D Guidance System', 'PureGEL cushioning', 'Stability for overpronators'],
  },
  {
    name: 'Gel-Nimbus 26', brand: 'ASICS', category: 'running', price: 15999, mrp: 16999, color: 'Glacier Grey',
    image: img('1562183241-b937e95585b6'), sizes: s([4, 5, 7, 6, 5, 3]),
    description: 'Cloud-like comfort for easy and long runs. FF BLAST+ ECO foam and PureGEL deliver soft landings, and the knit upper adds a smooth, sock-like fit.',
    features: ['FF BLAST+ ECO foam', 'PureGEL technology', 'Soft knit upper'],
  },
  {
    name: 'Gel-Lyte III', brand: 'ASICS', category: 'casual', price: 9999, color: 'Cream / Burgundy',
    image: img('1525966222134-fcfa99b8ae77'), sizes: s([4, 5, 6, 0, 4, 2]),
    description: 'Famous for its split tongue, the Gel-Lyte III blends 90s running heritage with GEL cushioning for a comfortable, collectible sneaker you can wear every day.',
    features: ['Signature split tongue', 'GEL heel cushioning', 'Suede and mesh upper'],
  },
  {
    name: 'Gel-Hoop V15', brand: 'ASICS', category: 'basketball', price: 8999, mrp: 10499, color: 'White / Blue',
    image: img('1607522370275-f14206abe5d3'), sizes: s([3, 4, 5, 5, 4, 2]),
    description: 'A lightweight court shoe with GEL cushioning for impact protection and a supportive upper for quick cuts. A solid choice for indoor games and practice.',
    features: ['GEL impact protection', 'Lightweight upper', 'Non-marking rubber outsole'],
  },
];
