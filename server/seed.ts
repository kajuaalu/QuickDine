import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectToMongoDB, disconnectFromMongoDB } from "./config/db.js";
import User, { IUser } from "./models/User.js";
import Restaurant, { IRestaurant } from "./models/Restaurant.js";
import { Booking } from "./models/Booking.js";
import { Review } from "./models/Review.js";

const demoUsers = [
  {
    name: "QuickDine Diner",
    email: "diner@quickdine.test",
    phone: "+15550001001",
    password: "user123",
    role: "user" as const,
  },
  {
    name: "QuickDine Admin",
    email: "admin@quickdine.test",
    phone: "+15550001002",
    password: "admin123",
    role: "admin" as const,
  },
  {
    name: "QuickDine Owner",
    email: "owner@quickdine.test",
    phone: "+15550001003",
    password: "owner123",
    role: "owner" as const,
  },
];

const restaurantTemplates = [
  {
    name: "Himalayan Thakali Kitchen",
    slug: "himalayan-thakali-kitchen",
    description: "Authentic Nepali thakali sets, momo, and seasonal mountain flavors in a warm family-friendly setting.",
    cuisine: "Nepali",
    cuisines: ["Nepali"],
    signatureDishes: ["Thakali Set", "Chicken Momo", "Gundruk Soup"],
    dietaryOptions: ["halal", "gluten-free"],
    suitableFor: ["family gathering", "casual dining", "birthday"],
    priceRange: "$$" as const,
    rating: 0,
    reviewCount: 0,
    bookingCount: 18,
    location: "Kathmandu",
    address: "Lazimpat, Kathmandu",
    coordinates: { lat: 27.7219, lng: 85.324 },
    image: "/restaurant_1.png",
    images: ["/restaurant_1.png"],
    chef: "Mina Gurung",
    tags: ["Nepali", "Momo", "Family Friendly"],
    availableSlots: ["12:00", "13:00", "18:00", "19:00", "20:00"],
    openingHours: "11:00 AM - 10:00 PM",
    offers: [{ title: "10% off family dinner", description: "Valid on family gatherings", discountPercent: 10, isActive: true }],
    featured: true,
    exclusive: false,
    status: "approved" as const,
    totalSeats: 40,
  },
  {
    name: "Spice Route Indian Grill",
    slug: "spice-route-indian-grill",
    description: "North and South Indian classics with tandoor specials, biryani, and rich vegetarian options.",
    cuisine: "Indian",
    cuisines: ["Indian"],
    signatureDishes: ["Butter Chicken", "Paneer Tikka", "Hyderabadi Biryani"],
    dietaryOptions: ["vegetarian", "halal", "gluten-free"],
    suitableFor: ["family gathering", "celebration", "casual dining"],
    priceRange: "$$" as const,
    rating: 0,
    reviewCount: 0,
    bookingCount: 24,
    location: "Lalitpur",
    address: "Jhamsikhel, Lalitpur",
    coordinates: { lat: 27.6766, lng: 85.3168 },
    image: "/restaurant_2.jpg",
    images: ["/restaurant_2.jpg"],
    chef: "Arjun Singh",
    tags: ["Indian", "Biryani", "Tandoor"],
    availableSlots: ["12:30", "13:30", "18:30", "19:30", "20:30"],
    openingHours: "12:00 PM - 10:30 PM",
    offers: [{ title: "Lunch combo deal", description: "Special lunch pricing", discountPercent: 15, isActive: true }],
    featured: true,
    exclusive: false,
    status: "approved" as const,
    totalSeats: 50,
  },
  {
    name: "Seoul Bowl Korean BBQ",
    slug: "seoul-bowl-korean-bbq",
    description: "Korean BBQ, bibimbap, and sharing plates perfect for groups and celebrations.",
    cuisine: "Korean",
    cuisines: ["Korean"],
    signatureDishes: ["Korean BBQ Platter", "Bibimbap", "Kimchi Jjigae"],
    dietaryOptions: ["halal"],
    suitableFor: ["birthday", "celebration", "family gathering"],
    priceRange: "$$$" as const,
    rating: 0,
    reviewCount: 0,
    bookingCount: 15,
    location: "Kathmandu",
    address: "Durbarmarg, Kathmandu",
    coordinates: { lat: 27.712, lng: 85.3177 },
    image: "/restaurant_3.jpg",
    images: ["/restaurant_3.jpg"],
    chef: "Min-Jae Park",
    tags: ["Korean", "BBQ", "Group Dining"],
    availableSlots: ["17:00", "18:00", "19:00", "20:00", "21:00"],
    openingHours: "1:00 PM - 10:00 PM",
    offers: [],
    featured: false,
    exclusive: false,
    status: "approved" as const,
    totalSeats: 35,
  },
  {
    name: "Dragon Wok Chinese House",
    slug: "dragon-wok-chinese-house",
    description: "Classic Chinese comfort dishes, dumplings, and wok-fired noodles for casual meals and business lunches.",
    cuisine: "Chinese",
    cuisines: ["Chinese"],
    signatureDishes: ["Dim Sum Platter", "Kung Pao Chicken", "Veg Hakka Noodles"],
    dietaryOptions: ["vegetarian", "vegan"],
    suitableFor: ["business meeting", "casual dining", "family gathering"],
    priceRange: "$" as const,
    rating: 0,
    reviewCount: 0,
    bookingCount: 30,
    location: "Bhaktapur",
    address: "Suryabinayak, Bhaktapur",
    coordinates: { lat: 27.671, lng: 85.4298 },
    image: "/restaurant_4.png",
    images: ["/restaurant_4.png"],
    chef: "Li Wei",
    tags: ["Chinese", "Noodles", "Dumplings"],
    availableSlots: ["11:30", "12:30", "13:30", "18:00", "19:00", "20:00"],
    openingHours: "11:00 AM - 9:30 PM",
    offers: [{ title: "Weekday value meal", description: "Best value on weekdays", discountPercent: 20, isActive: true }],
    featured: true,
    exclusive: false,
    status: "approved" as const,
    totalSeats: 60,
  },
  {
    name: "Green Leaf Vegan Bistro",
    slug: "green-leaf-vegan-bistro",
    description: "Plant-based Nepali and international dishes with fresh seasonal ingredients.",
    cuisine: "Vegetarian",
    cuisines: ["Vegetarian", "Nepali"],
    signatureDishes: ["Vegan Momo", "Buddha Bowl", "Tofu Choila"],
    dietaryOptions: ["vegetarian", "vegan", "gluten-free"],
    suitableFor: ["casual dining", "date night", "business meeting"],
    priceRange: "$$" as const,
    rating: 0,
    reviewCount: 0,
    bookingCount: 12,
    location: "Pokhara",
    address: "Lakeside, Pokhara",
    coordinates: { lat: 28.2096, lng: 83.9856 },
    image: "/restaurant_6.png",
    images: ["/restaurant_6.png"],
    chef: "Suman Shrestha",
    tags: ["Vegan", "Healthy", "Lakeside"],
    availableSlots: ["12:00", "13:00", "17:30", "19:00", "20:30"],
    openingHours: "10:00 AM - 9:00 PM",
    offers: [],
    featured: false,
    exclusive: false,
    status: "approved" as const,
    totalSeats: 28,
  },
  {
    name: "L'Artiste",
    slug: "l-artiste",
    description: "An avant-garde journey through modern French gastronomy, blending classic foundations with contemporary presentation.",
    cuisine: "French",
    cuisines: ["French"],
    signatureDishes: ["Tasting Menu", "Duck Confit", "Souffle"],
    dietaryOptions: ["vegetarian"],
    suitableFor: ["date night", "celebration", "business meeting"],
    priceRange: "$$$$" as const,
    rating: 0,
    reviewCount: 0,
    bookingCount: 22,
    location: "Kathmandu",
    address: "Sanepa, Lalitpur",
    coordinates: { lat: 27.684, lng: 85.305 },
    image: "/restaurant_5.png",
    images: ["/restaurant_5.png"],
    chef: "Jean-Pierre Dubois",
    tags: ["French", "Fine Dining", "Romantic"],
    availableSlots: ["17:00", "18:30", "20:00"],
    openingHours: "5:00 PM - 11:00 PM",
    offers: [{ title: "Date night dessert", description: "Complimentary dessert for couples", isActive: true }],
    featured: true,
    exclusive: true,
    status: "approved" as const,
    totalSeats: 20,
  },
];

function futureDate(daysFromNow: number): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + daysFromNow);
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

async function seedData(): Promise<void> {
  if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PRODUCTION !== "true") {
    throw new Error("Refusing to seed demo data in production.");
  }

  await connectToMongoDB();

  try {
    const seededUsers: Partial<Record<"user" | "admin" | "owner", IUser>> = {};

    for (const demoUser of demoUsers) {
      const password = await bcrypt.hash(demoUser.password, 10);
      const existing = await User.findOne({ email: demoUser.email });

      if (existing) {
        await User.updateOne(
          { _id: existing._id },
          { $set: { name: demoUser.name, phone: demoUser.phone, password, role: demoUser.role } }
        );
        seededUsers[demoUser.role] = (await User.findById(existing._id)) as IUser;
        console.log(`Updated ${demoUser.role} account ${demoUser.email}`);
      } else {
        seededUsers[demoUser.role] = await User.create({
          name: demoUser.name,
          email: demoUser.email,
          phone: demoUser.phone,
          password,
          role: demoUser.role,
        });
        console.log(`Created ${demoUser.role} account ${demoUser.email}`);
      }
    }

    const owner = seededUsers.owner;
    const diner = seededUsers.user;
    if (!owner || !diner) throw new Error("Failed to seed owner and diner accounts.");

    const seededRestaurants: IRestaurant[] = [];
    for (const template of restaurantTemplates) {
      const restaurant = await Restaurant.findOneAndUpdate(
        { slug: template.slug },
        { $set: { ...template, owner: owner._id } },
        { upsert: true, new: true, runValidators: true }
      );
      if (!restaurant) throw new Error(`Failed to seed restaurant ${template.name}`);
      seededRestaurants.push(restaurant);
      console.log(`Seeded restaurant ${template.name}`);
    }

    // Seed a couple of real reviews and recalculate ratings
    const reviewSeeds = [
      { slug: "himalayan-thakali-kitchen", rating: 5, comment: "Amazing thakali set and momo. Great for family dinner." },
      { slug: "spice-route-indian-grill", rating: 4, comment: "Biryani was excellent and vegetarian options were solid." },
      { slug: "dragon-wok-chinese-house", rating: 4, comment: "Good value and quick service." },
      { slug: "l-artiste", rating: 5, comment: "Perfect date night experience." },
    ];

    for (const rs of reviewSeeds) {
      const restaurant = seededRestaurants.find((r) => r.slug === rs.slug);
      if (!restaurant) continue;
      await Review.findOneAndUpdate(
        { user: diner._id, restaurant: restaurant._id },
        { $set: { rating: rs.rating, comment: rs.comment } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    // Recalculate rating/reviewCount from reviews
    for (const restaurant of seededRestaurants) {
      const agg = await Review.aggregate([
        { $match: { restaurant: restaurant._id } },
        { $group: { _id: "$restaurant", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]);
      const avgRating = agg[0]?.avgRating ? Math.round(agg[0].avgRating * 10) / 10 : 0;
      const reviewCount = agg[0]?.count || 0;
      await Restaurant.updateOne({ _id: restaurant._id }, { $set: { rating: avgRating, reviewCount } });
    }

    const bySlug = (slug: string) => seededRestaurants.find((r) => r.slug === slug);

    const bookingSeeds = [
      { restaurant: bySlug("himalayan-thakali-kitchen"), date: futureDate(2), time: "19:00", guests: 2, bookingId: "QD-DEMO-001", occasion: "Family gathering" },
      { restaurant: bySlug("dragon-wok-chinese-house"), date: futureDate(-1), time: "13:30", guests: 4, bookingId: "QD-DEMO-002", occasion: "Business meeting", status: "completed" as const },
      { restaurant: bySlug("l-artiste"), date: futureDate(5), time: "20:00", guests: 2, bookingId: "QD-DEMO-003", occasion: "Date night" },
    ];

    for (const b of bookingSeeds) {
      if (!b.restaurant) continue;
      await Booking.findOneAndUpdate(
        { bookingId: b.bookingId },
        {
          $set: {
            user: diner._id,
            restaurant: b.restaurant._id,
            date: b.date,
            time: b.time,
            guests: b.guests,
            occasion: b.occasion || "",
            specialRequests: "",
            status: b.status ?? "confirmed",
          },
          $setOnInsert: { bookingId: b.bookingId },
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    console.log("Demo data seeded successfully.");
    console.log("Demo accounts: diner@quickdine.test/user123, owner@quickdine.test/owner123, admin@quickdine.test/admin123");
  } finally {
    await disconnectFromMongoDB();
  }
}

seedData().catch((error: unknown) => {
  console.error("Failed to seed demo data:", error);
  process.exitCode = 1;
});
