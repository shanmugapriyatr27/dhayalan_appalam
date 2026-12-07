/**
 * Authentic product catalog and business details for Dhayalan Appalam.
 * All product names, descriptions, and prices are preserved from the original project.
 */
(function (global) {
  "use strict";

  const DHAYALAN_BUSINESS = {
    name: "Dhayalan Appalam Company",
    shortName: "DHAYALAN APPALAM",
    tagline: "Traditional Homemade Crispy Appalams",
    since: "2015",
    location: "Madurai, Tamil Nadu",
    phone: "+91 9876543210",
    email: "dhayalanappalam@gmail.com",
    instagram: "https://www.instagram.com/dhayalanappalam/",
    aboutSummary:
      "Dhayalan Appalam Company is one of the trusted traditional appalam manufacturers in Madurai since 2015. We prepare premium handmade appalams using hygienic methods, authentic ingredients and traditional recipes."
  };

  const DHAYALAN_PRODUCTS = [
    {
      id: "urad-appalam",
      name: "Urad Appalam",
      category: "classic",
      categoryLabel: "Classic",
      description:
        "Traditional urad dal appalam with crispy texture and authentic homemade flavor.",
      image: "https://5.imimg.com/data5/PW/LA/MY-49319903/urad-dal-appalam-1000x1000.png",
      fallbackImage: "images/roll.jpeg",
      prices: {
        "Half KG": 180,
        "1 KG": 350
      },
      packetOptions: [1, 2, 3, 4],
      featured: true
    },
    {
      id: "pepper-appalam",
      name: "Pepper Appalam",
      category: "spiced",
      categoryLabel: "Spiced",
      description:
        "Spicy pepper appalam made with premium black pepper for extra crunch and flavor.",
      image: "https://i.pinimg.com/736x/2f/16/2a/2f162a27391ad383c80b436dcbf13e81.jpg",
      fallbackImage: "images/front.jpeg",
      prices: {
        "Half KG": 220,
        "1 KG": 420
      },
      packetOptions: [1, 2, 3, 4],
      featured: true
    },
    {
      id: "garlic-appalam",
      name: "Garlic Appalam",
      category: "spiced",
      categoryLabel: "Spiced",
      description:
        "Garlic flavored appalam with rich aroma and delicious homemade crispy taste.",
      image: "https://i.pinimg.com/736x/5a/fc/71/5afc71339d4421d8bb75eefa7819339f.jpg",
      fallbackImage: "images/roll.jpeg",
      prices: {
        "Half KG": 250,
        "1 KG": 480
      },
      packetOptions: [1, 2, 3, 4],
      featured: true
    },
    {
      id: "rice-appalam",
      name: "Rice Appalam",
      category: "classic",
      categoryLabel: "Classic",
      description:
        "Light crispy rice appalam prepared using traditional rice flour methods.",
      image: "https://i.pinimg.com/1200x/71/1d/c8/711dc84359bdce2f9278df8812def2ff.jpg",
      fallbackImage: "images/front.jpeg",
      prices: {
        "Half KG": 150,
        "1 KG": 300
      },
      packetOptions: [1, 2, 3, 4],
      featured: false
    },
    {
      id: "jeera-chips",
      name: "Jeera Chips",
      category: "spiced",
      categoryLabel: "Spiced",
      description:
        "Jeera chips (or) Appalam with spicy traditional taste and crispy texture.",
      image: "https://i.pinimg.com/736x/bc/a4/4b/bca44b3d5b41b16f62eef7800a9eaedd.jpg",
      fallbackImage: "images/roll.jpeg",
      prices: {
        "Half KG": 230,
        "1 KG": 450
      },
      packetOptions: [1, 2, 3, 4],
      featured: true
    }
  ];

  global.DHAYALAN_DATA = {
    business: DHAYALAN_BUSINESS,
    products: DHAYALAN_PRODUCTS
  };
})(window);
