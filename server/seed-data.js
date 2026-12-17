// Sample catalogue and default settings, loaded into an empty database on first start.
// Set SEED_SAMPLE_PRODUCTS=false to start with an empty shop.
export const SEED_SETTINGS = {
  "brand": "Xavier Imports & Shop",
  "tagline": "Quality from Around the World.",
  "whatsapp": "254718880567",
  "phone": "",
  "email": "",
  "location": "",
  "social": {
    "instagram": "",
    "facebook": "",
    "tiktok": ""
  },
  "gbpToKes": 170,
  "serviceFee": 0.1
};

export const SEED_PRODUCTS = [
 {
  "id": "toyota-rav4-2020",
  "name": "Toyota RAV4 Hybrid Excel",
  "cat": "cars",
  "type": "SUV",
  "brand": "Toyota",
  "price": 4650000,
  "avail": "import",
  "qty": null,
  "images": [
   "car-rav4",
   "cat-cars"
  ],
  "desc": "A UK-spec RAV4 hybrid with the efficiency Kenyan drivers want and the comfort of the top Excel trim.",
  "specs": {
   "Engine": "2.5L hybrid",
   "Drive": "AWD",
   "Seats": "5",
   "Colour": "Silver"
  },
  "vehicle": {
   "make": "Toyota",
   "model": "RAV4",
   "year": 2020,
   "fuel": "Hybrid",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": 41000,
   "condition": "Very good, full service history",
   "ukPrice": 21500
  },
  "featured": true,
  "isNew": true,
  "pick": false,
  "added": "2026-12-08",
  "popularity": 96,
  "sample": true
 },
 {
  "id": "mazda-cx5-2019",
  "name": "Mazda CX-5 Sport Nav+",
  "cat": "cars",
  "type": "SUV",
  "brand": "Mazda",
  "price": 3250000,
  "avail": "stock",
  "qty": null,
  "images": [
   "car-cx5"
  ],
  "desc": "Sharp styling, a quality cabin and a smooth 2.0 petrol engine. Already cleared and ready to view.",
  "specs": {
   "Engine": "2.0L petrol",
   "Drive": "2WD",
   "Seats": "5",
   "Colour": "Soul red"
  },
  "vehicle": {
   "make": "Mazda",
   "model": "CX-5",
   "year": 2019,
   "fuel": "Petrol",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": 46000,
   "condition": "Excellent"
  },
  "featured": false,
  "isNew": false,
  "pick": true,
  "added": "2026-11-20",
  "popularity": 88,
  "sample": true
 },
 {
  "id": "subaru-forester-2019",
  "name": "Subaru Forester 2.0i XE",
  "cat": "cars",
  "type": "SUV",
  "brand": "Subaru",
  "price": 3400000,
  "avail": "import",
  "qty": null,
  "images": [
   "car-forester"
  ],
  "desc": "Symmetrical all-wheel drive and strong ground clearance, a favourite for Kenyan roads.",
  "specs": {
   "Engine": "2.0L petrol",
   "Drive": "AWD",
   "Seats": "5",
   "Colour": "Blue"
  },
  "vehicle": {
   "make": "Subaru",
   "model": "Forester",
   "year": 2019,
   "fuel": "Petrol",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": 52000,
   "condition": "Very good",
   "ukPrice": 15900
  },
  "featured": false,
  "isNew": false,
  "pick": false,
  "added": "2026-11-02",
  "popularity": 80,
  "sample": true
 },
 {
  "id": "range-rover-evoque-2019",
  "name": "Range Rover Evoque R-Dynamic",
  "cat": "cars",
  "type": "SUV",
  "brand": "Land Rover",
  "price": 5200000,
  "avail": "stock",
  "qty": null,
  "images": [
   "car-evoque"
  ],
  "desc": "British design with a premium cabin, panoramic roof and efficient diesel engine.",
  "specs": {
   "Engine": "2.0L diesel",
   "Drive": "AWD",
   "Seats": "5",
   "Colour": "Firenze red"
  },
  "vehicle": {
   "make": "Land Rover",
   "model": "Evoque",
   "year": 2019,
   "fuel": "Diesel",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": 52000,
   "condition": "Excellent"
  },
  "featured": true,
  "isNew": false,
  "pick": true,
  "added": "2026-11-15",
  "popularity": 92,
  "sample": true
 },
 {
  "id": "toyota-corolla-2021",
  "name": "Toyota Corolla Hybrid Design",
  "cat": "cars",
  "type": "Sedan",
  "brand": "Toyota",
  "price": 2950000,
  "avail": "import",
  "qty": null,
  "images": [
   "car-corolla"
  ],
  "desc": "Low running costs, Toyota reliability and a refined hybrid drive.",
  "specs": {
   "Engine": "1.8L hybrid",
   "Drive": "2WD",
   "Seats": "5",
   "Colour": "Pearl white"
  },
  "vehicle": {
   "make": "Toyota",
   "model": "Corolla",
   "year": 2021,
   "fuel": "Hybrid",
   "trans": "Automatic",
   "body": "Sedan",
   "mileage": 29000,
   "condition": "Excellent",
   "ukPrice": 13200
  },
  "featured": false,
  "isNew": true,
  "pick": false,
  "added": "2026-12-05",
  "popularity": 85,
  "sample": true
 },
 {
  "id": "vw-polo-2019",
  "name": "Volkswagen Polo GTI",
  "cat": "cars",
  "type": "Hatchback",
  "brand": "Volkswagen",
  "price": 2350000,
  "avail": "stock",
  "qty": null,
  "images": [
   "car-polo"
  ],
  "desc": "A compact hatchback with real performance and German build quality.",
  "specs": {
   "Engine": "2.0L TSI petrol",
   "Drive": "2WD",
   "Seats": "5",
   "Colour": "White"
  },
  "vehicle": {
   "make": "Volkswagen",
   "model": "Polo",
   "year": 2019,
   "fuel": "Petrol",
   "trans": "Automatic",
   "body": "Hatchback",
   "mileage": 33000,
   "condition": "Very good"
  },
  "featured": false,
  "isNew": false,
  "pick": false,
  "added": "2026-10-22",
  "popularity": 74,
  "sample": true
 },
 {
  "id": "toyota-hilux-2021",
  "name": "Toyota Hilux Invincible X",
  "cat": "cars",
  "type": "Pickup",
  "brand": "Toyota",
  "price": 6200000,
  "avail": "import",
  "qty": null,
  "images": [
   "car-hilux"
  ],
  "desc": "The double-cab workhorse, built for business, farm and safari alike.",
  "specs": {
   "Engine": "2.8L diesel",
   "Drive": "4x4",
   "Seats": "5",
   "Colour": "White"
  },
  "vehicle": {
   "make": "Toyota",
   "model": "Hilux",
   "year": 2021,
   "fuel": "Diesel",
   "trans": "Automatic",
   "body": "Pickup",
   "mileage": 38000,
   "condition": "Very good",
   "ukPrice": 28500
  },
  "featured": true,
  "isNew": true,
  "pick": false,
  "added": "2026-12-10",
  "popularity": 94,
  "sample": true
 },
 {
  "id": "mercedes-g63-2019",
  "name": "Mercedes-AMG G 63",
  "cat": "cars",
  "type": "Luxury SUV",
  "brand": "Mercedes-Benz",
  "price": null,
  "avail": "request",
  "qty": null,
  "images": [
   "car-gclass"
  ],
  "desc": "The icon of luxury off-roaders. Sourced to order from UK dealers.",
  "specs": {
   "Engine": "4.0L V8 biturbo",
   "Drive": "4x4",
   "Seats": "5"
  },
  "vehicle": {
   "make": "Mercedes-Benz",
   "model": "G 63",
   "year": 2019,
   "fuel": "Petrol",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": null,
   "condition": "Sourced to your specification"
  },
  "featured": true,
  "isNew": false,
  "pick": true,
  "added": "2026-11-28",
  "popularity": 90,
  "sample": true
 },
 {
  "id": "mercedes-c-coupe-2020",
  "name": "Mercedes-Benz C 300 Coupe AMG Line",
  "cat": "cars",
  "type": "Coupe",
  "brand": "Mercedes-Benz",
  "price": 4900000,
  "avail": "import",
  "qty": null,
  "images": [
   "car-cclass"
  ],
  "desc": "Elegant two-door coupe with AMG Line styling and a premium interior.",
  "specs": {
   "Engine": "2.0L turbo petrol",
   "Drive": "2WD",
   "Seats": "4",
   "Colour": "Silver"
  },
  "vehicle": {
   "make": "Mercedes-Benz",
   "model": "C-Class",
   "year": 2020,
   "fuel": "Petrol",
   "trans": "Automatic",
   "body": "Coupe",
   "mileage": 35000,
   "condition": "Excellent",
   "ukPrice": 22900
  },
  "featured": false,
  "isNew": false,
  "pick": false,
  "added": "2026-11-10",
  "popularity": 78,
  "sample": true
 },
 {
  "id": "bmw-x5-2020",
  "name": "BMW X5 xDrive30d M Sport",
  "cat": "cars",
  "type": "Luxury SUV",
  "brand": "BMW",
  "price": null,
  "avail": "import",
  "qty": null,
  "images": [
   "car-bmwx5"
  ],
  "desc": "Seven-seat capable luxury SUV with strong diesel performance.",
  "specs": {
   "Engine": "3.0L diesel",
   "Drive": "AWD",
   "Seats": "5–7"
  },
  "vehicle": {
   "make": "BMW",
   "model": "X5",
   "year": 2020,
   "fuel": "Diesel",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": 44000,
   "condition": "Very good",
   "ukPrice": 36500
  },
  "featured": false,
  "isNew": true,
  "pick": false,
  "added": "2026-12-01",
  "popularity": 86,
  "sample": true
 },
 {
  "id": "range-rover-vogue-2019",
  "name": "Range Rover Vogue SE",
  "cat": "cars",
  "type": "Luxury SUV",
  "brand": "Land Rover",
  "price": null,
  "avail": "request",
  "qty": null,
  "images": [
   "car-rangerover",
   "hero-rr"
  ],
  "desc": "The flagship British luxury SUV, sourced from UK dealers on request.",
  "specs": {
   "Engine": "3.0L diesel",
   "Drive": "AWD",
   "Seats": "5"
  },
  "vehicle": {
   "make": "Land Rover",
   "model": "Range Rover",
   "year": 2019,
   "fuel": "Diesel",
   "trans": "Automatic",
   "body": "SUV",
   "mileage": null,
   "condition": "Sourced to your specification"
  },
  "featured": true,
  "isNew": false,
  "pick": false,
  "added": "2026-10-30",
  "popularity": 89,
  "sample": true
 },
 {
  "id": "sport-bike-650",
  "name": "Sport motorcycle 650cc",
  "cat": "cars",
  "type": "Motorcycle",
  "brand": "Various",
  "price": null,
  "avail": "request",
  "qty": null,
  "images": [
   "car-moto"
  ],
  "desc": "Sport and touring motorcycles sourced from the UK to order.",
  "specs": {
   "Engine": "About 650cc",
   "Type": "Sport"
  },
  "vehicle": {
   "make": "Various",
   "model": "Sport bike",
   "year": 2021,
   "fuel": "Petrol",
   "trans": "Manual",
   "body": "Motorcycle",
   "mileage": null,
   "condition": "Sourced to your specification"
  },
  "featured": false,
  "isNew": false,
  "pick": false,
  "added": "2026-10-12",
  "popularity": 60,
  "sample": true
 },
 {
  "id": "iphone-15-pro",
  "name": "iPhone 15 Pro 256GB",
  "cat": "electronics",
  "type": "Smartphone",
  "brand": "Apple",
  "price": 135000,
  "avail": "stock",
  "qty": null,
  "images": [
   "ph-iphone15"
  ],
  "desc": "UK model, unlocked and tested. Works on Safaricom, Airtel and Telkom.",
  "specs": {
   "Storage": "256GB",
   "Network": "Unlocked 5G",
   "Colour": "White titanium",
   "Condition": "Excellent"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-09",
  "popularity": 99,
  "sample": true
 },
 {
  "id": "iphone-14",
  "name": "iPhone 14 128GB",
  "cat": "electronics",
  "type": "Smartphone",
  "brand": "Apple",
  "price": 78000,
  "avail": "stock",
  "qty": null,
  "images": [
   "ph-iphone14"
  ],
  "desc": "A great-value iPhone, unlocked and fully tested.",
  "specs": {
   "Storage": "128GB",
   "Network": "Unlocked 5G",
   "Condition": "Very good"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-18",
  "popularity": 93,
  "sample": true
 },
 {
  "id": "galaxy-s24-ultra",
  "name": "Samsung Galaxy S24 Ultra",
  "cat": "electronics",
  "type": "Smartphone",
  "brand": "Samsung",
  "price": 125000,
  "avail": "import",
  "qty": null,
  "images": [
   "ph-s24"
  ],
  "desc": "Samsung’s flagship with S Pen and a 200MP camera, sourced from the UK.",
  "specs": {
   "Storage": "256GB",
   "Network": "Unlocked 5G, dual SIM",
   "Condition": "Like new"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-06",
  "popularity": 91,
  "sample": true
 },
 {
  "id": "pixel-8-pro",
  "name": "Google Pixel 8 Pro",
  "cat": "electronics",
  "type": "Smartphone",
  "brand": "Google",
  "price": 82000,
  "avail": "import",
  "qty": null,
  "images": [
   "ph-pixel"
  ],
  "desc": "Pure Android and one of the best cameras on any phone.",
  "specs": {
   "Storage": "128GB",
   "Network": "Unlocked 5G",
   "Condition": "Excellent"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-11-05",
  "popularity": 70,
  "sample": true
 },
 {
  "id": "macbook-air-m3",
  "name": "MacBook Air 13\" M3",
  "cat": "electronics",
  "type": "Laptop",
  "brand": "Apple",
  "price": 155000,
  "avail": "stock",
  "qty": null,
  "images": [
   "lt-mba"
  ],
  "desc": "Thin, silent and all-day battery. UK keyboard.",
  "specs": {
   "Chip": "Apple M3",
   "Memory": "16GB",
   "Storage": "512GB SSD",
   "Keyboard": "UK English"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-22",
  "popularity": 95,
  "sample": true
 },
 {
  "id": "macbook-pro-14",
  "name": "MacBook Pro 14\" M2 Pro",
  "cat": "electronics",
  "type": "Laptop",
  "brand": "Apple",
  "price": 215000,
  "avail": "import",
  "qty": null,
  "images": [
   "lt-mbp"
  ],
  "desc": "Pro performance for creators, editors and developers.",
  "specs": {
   "Chip": "Apple M2 Pro",
   "Memory": "16GB",
   "Storage": "1TB SSD"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-03",
  "popularity": 84,
  "sample": true
 },
 {
  "id": "dell-xps-13",
  "name": "Dell XPS 13 Plus",
  "cat": "electronics",
  "type": "Laptop",
  "brand": "Dell",
  "price": 118000,
  "avail": "import",
  "qty": null,
  "images": [
   "lt-xps"
  ],
  "desc": "Premium Windows ultrabook with a stunning display.",
  "specs": {
   "Processor": "Intel Core i7",
   "Memory": "16GB",
   "Storage": "512GB SSD"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-10-28",
  "popularity": 72,
  "sample": true
 },
 {
  "id": "thinkpad-t14",
  "name": "Lenovo ThinkPad T14",
  "cat": "electronics",
  "type": "Laptop",
  "brand": "Lenovo",
  "price": 72000,
  "avail": "stock",
  "qty": null,
  "images": [
   "lt-thinkpad"
  ],
  "desc": "Business-grade reliability. Tested, wiped and ready to work.",
  "specs": {
   "Processor": "AMD Ryzen 7",
   "Memory": "16GB",
   "Storage": "512GB SSD"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-12",
  "popularity": 81,
  "sample": true
 },
 {
  "id": "ipad-air",
  "name": "iPad Air 11\"",
  "cat": "electronics",
  "type": "Tablet",
  "brand": "Apple",
  "price": 95000,
  "avail": "import",
  "qty": null,
  "images": [
   "el-ipad"
  ],
  "desc": "Light, powerful and perfect for study, work and play.",
  "specs": {
   "Storage": "128GB",
   "Connectivity": "Wi-Fi"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-07",
  "popularity": 83,
  "sample": true
 },
 {
  "id": "apple-watch",
  "name": "Apple Watch Series 9",
  "cat": "electronics",
  "type": "Smartwatch",
  "brand": "Apple",
  "price": 52000,
  "avail": "stock",
  "qty": null,
  "images": [
   "el-watch"
  ],
  "desc": "Health, fitness and notifications on your wrist.",
  "specs": {
   "Size": "45mm",
   "Band": "Sport band"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-11-08",
  "popularity": 77,
  "sample": true
 },
 {
  "id": "sony-alpha",
  "name": "Sony Alpha mirrorless camera",
  "cat": "electronics",
  "type": "Camera",
  "brand": "Sony",
  "price": 165000,
  "avail": "import",
  "qty": null,
  "images": [
   "el-camera"
  ],
  "desc": "Full-frame image quality for photographers and content creators.",
  "specs": {
   "Type": "Mirrorless",
   "Video": "4K"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-25",
  "popularity": 79,
  "sample": true
 },
 {
  "id": "playstation-5",
  "name": "PlayStation 5",
  "cat": "electronics",
  "type": "Gaming console",
  "brand": "Sony",
  "price": 79000,
  "avail": "stock",
  "qty": null,
  "images": [
   "el-ps5"
  ],
  "desc": "Next-generation gaming with a UK plug and controller included.",
  "specs": {
   "Storage": "825GB",
   "Edition": "Disc"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-30",
  "popularity": 97,
  "sample": true
 },
 {
  "id": "wireless-headphones",
  "name": "Wireless noise-cancelling headphones",
  "cat": "electronics",
  "type": "Headphones",
  "brand": "Various",
  "price": 28000,
  "avail": "stock",
  "qty": null,
  "images": [
   "el-headphones"
  ],
  "desc": "Over-ear comfort with active noise cancelling. Brands to your choice.",
  "specs": {
   "Type": "Over-ear",
   "Connection": "Bluetooth"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-10-18",
  "popularity": 68,
  "sample": true
 },
 {
  "id": "samsung-55-tv",
  "name": "Samsung 55\" 4K Smart TV",
  "cat": "home",
  "type": "Television",
  "brand": "Samsung",
  "price": 72000,
  "avail": "import",
  "qty": null,
  "images": [
   "ho-tv"
  ],
  "desc": "Crystal-clear 4K picture with smart apps built in.",
  "specs": {
   "Screen": "55 inch",
   "Resolution": "4K UHD"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-04",
  "popularity": 87,
  "sample": true
 },
 {
  "id": "french-door-fridge",
  "name": "French-door refrigerator",
  "cat": "home",
  "type": "Refrigerator",
  "brand": "LG",
  "price": 210000,
  "avail": "request",
  "qty": null,
  "images": [
   "ho-fridge"
  ],
  "desc": "Large-capacity fridge freezer, sourced to your size and finish.",
  "specs": {
   "Style": "French door",
   "Finish": "Stainless steel"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-14",
  "popularity": 66,
  "sample": true
 },
 {
  "id": "bosch-washer",
  "name": "Bosch front-load washing machine 8kg",
  "cat": "home",
  "type": "Washing machine",
  "brand": "Bosch",
  "price": 68000,
  "avail": "import",
  "qty": null,
  "images": [
   "ho-washer"
  ],
  "desc": "Quiet, efficient German engineering for everyday laundry.",
  "specs": {
   "Capacity": "8kg",
   "Type": "Front load"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-10-25",
  "popularity": 64,
  "sample": true
 },
 {
  "id": "microwave-oven",
  "name": "Microwave oven 25L",
  "cat": "home",
  "type": "Microwave",
  "brand": "Panasonic",
  "price": 14500,
  "avail": "stock",
  "qty": null,
  "images": [
   "ho-microwave"
  ],
  "desc": "Compact countertop microwave for everyday cooking.",
  "specs": {
   "Capacity": "25L"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-10-15",
  "popularity": 58,
  "sample": true
 },
 {
  "id": "cordless-vacuum",
  "name": "Cordless stick vacuum",
  "cat": "home",
  "type": "Vacuum cleaner",
  "brand": "Dyson",
  "price": 48000,
  "avail": "import",
  "qty": null,
  "images": [
   "ho-vacuum"
  ],
  "desc": "Powerful cordless cleaning for floors and carpets.",
  "specs": {
   "Type": "Cordless stick"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-02",
  "popularity": 75,
  "sample": true
 },
 {
  "id": "kitchen-blender",
  "name": "High-speed blender",
  "cat": "home",
  "type": "Kitchen appliance",
  "brand": "Ninja",
  "price": 12000,
  "avail": "stock",
  "qty": null,
  "images": [
   "ho-blender"
  ],
  "desc": "Smoothies, soups and sauces in seconds.",
  "specs": {
   "Power": "1000W"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-03",
  "popularity": 62,
  "sample": true
 },
 {
  "id": "classic-watch",
  "name": "Classic two-tone wristwatch",
  "cat": "lifestyle",
  "type": "Watch",
  "brand": "Various",
  "price": 38000,
  "avail": "request",
  "qty": null,
  "images": [
   "ls-watch"
  ],
  "desc": "Timeless analogue watches sourced from UK retailers on request.",
  "specs": {
   "Movement": "Quartz or automatic",
   "Strap": "Steel"
  },
  "isNew": false,
  "pick": true,
  "added": "2026-11-21",
  "popularity": 71,
  "sample": true
 },
 {
  "id": "leather-handbag",
  "name": "Leather handbag",
  "cat": "lifestyle",
  "type": "Bag",
  "brand": "Various",
  "price": 22000,
  "avail": "import",
  "qty": null,
  "images": [
   "ls-bag"
  ],
  "desc": "Genuine leather bags from UK brands and boutiques.",
  "specs": {
   "Material": "Leather"
  },
  "isNew": true,
  "pick": false,
  "added": "2026-12-01",
  "popularity": 65,
  "sample": true
 },
 {
  "id": "dumbbell-set",
  "name": "Dumbbell set",
  "cat": "lifestyle",
  "type": "Fitness equipment",
  "brand": "Various",
  "price": 18000,
  "avail": "stock",
  "qty": null,
  "images": [
   "ls-gym"
  ],
  "desc": "Home-gym dumbbells for strength training.",
  "specs": {
   "Type": "Pair"
  },
  "isNew": false,
  "pick": false,
  "added": "2026-10-20",
  "popularity": 55,
  "sample": true
 }
];
