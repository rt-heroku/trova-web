import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? "postgresql://trova:password@localhost:5432/trova",
});

const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function hashPassword(password: string): Promise<string> {
  // Use better-auth's own hashing so logins work correctly
  const { hashPassword: baHash } = await import("better-auth/crypto");
  return baHash(password);
}

/** Create a user with a proper better-auth credential account */
async function createUser(data: {
  email: string;
  username: string;
  displayName: string;
  bio: string;
  role?: "ADMIN" | "USER";
  trustScore?: number;
  password: string;
}) {
  const user = await prisma.user.create({
    data: {
      email: data.email,
      username: data.username,
      displayName: data.displayName,
      bio: data.bio,
      role: data.role ?? "USER",
      trustScore: data.trustScore ?? 50,
    },
  });

  // Create the credential account (how better-auth stores email/password)
  const hashed = await hashPassword(data.password);
  await prisma.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: hashed,
    },
  });

  return user;
}

async function main() {
  console.log("Seeding Trova database...");

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.moderationAction.deleteMany();
  await prisma.transactionStatusLog.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.message.deleteMany();
  await prisma.messageThread.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.like.deleteMany();
  await prisma.friendship.deleteMany();
  await prisma.friendRequest.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.inviteCode.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.verification.deleteMany();
  await prisma.user.deleteMany();

  // Create users — all share the same dev password: "Trova2024!"
  const DEV_PASSWORD = "Trova2024!";

  const admin = await createUser({
    email: "admin@trova.mx",
    username: "admin",
    displayName: "Trova Admin",
    bio: "Platform administrator",
    role: "ADMIN",
    trustScore: 100,
    password: DEV_PASSWORD,
  });

  const carlos = await createUser({
    email: "carlos@trova.mx",
    username: "carlos_mx",
    displayName: "Carlos Reyes",
    bio: "Luxury watch collector. Rolex and Patek Philippe enthusiast.",
    trustScore: 85,
    password: DEV_PASSWORD,
  });

  const sofia = await createUser({
    email: "sofia@trova.mx",
    username: "sofia_luxe",
    displayName: "Sofia Mendez",
    bio: "Handbag aficionado. Hermes, Chanel, Louis Vuitton.",
    trustScore: 92,
    password: DEV_PASSWORD,
  });

  const diego = await createUser({
    email: "diego@trova.mx",
    username: "diego_auto",
    displayName: "Diego Herrera",
    bio: "Classic car dealer. Specializing in European sports cars.",
    trustScore: 78,
    password: DEV_PASSWORD,
  });

  const ana = await createUser({
    email: "ana@trova.mx",
    username: "ana_art",
    displayName: "Ana Torres",
    bio: "Contemporary art collector and gallery owner.",
    trustScore: 88,
    password: DEV_PASSWORD,
  });

  const users = [admin, carlos, sofia, diego, ana];
  console.log(`Created ${users.length} users (password: ${DEV_PASSWORD})`);

  // Create friendships (bidirectional — one row per pair)
  await prisma.friendship.createMany({
    data: [
      { userAId: carlos.id, userBId: sofia.id },
      { userAId: carlos.id, userBId: diego.id },
      { userAId: sofia.id, userBId: ana.id },
    ],
  });
  console.log("Created friendships");

  // Create products
  const products = await Promise.all([
    // Carlos's watches
    prisma.product.create({
      data: {
        title: "Rolex Submariner Date 126610LN",
        description:
          "2023 model, complete set with box and papers. Worn only a few times, virtually no marks. Crystal clear, bezel perfect.",
        price: 285000,
        currency: "MXN",
        category: "WATCHES",
        postType: "PRODUCT",
        condition: "LIKE_NEW",
        brand: "Rolex",
        location: "Mexico City",
        userId: carlos.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1587836374828-4dbafa94cf0e?w=800", sortOrder: 0, cloudinaryId: "seed" },
            { url: "https://images.unsplash.com/photo-1548171915-e79a380a2a4b?w=800", sortOrder: 1, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Patek Philippe Nautilus 5711/1A",
        description:
          "The iconic blue dial Nautilus. Full set, purchased in 2021. Exceptional condition with minor desk-diving marks.",
        price: 1450000,
        currency: "MXN",
        category: "WATCHES",
        postType: "PRODUCT",
        condition: "EXCELLENT",
        brand: "Patek Philippe",
        location: "Mexico City",
        userId: carlos.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Omega Speedmaster Moonwatch Professional",
        description: "2022 ref 310.30.42.50.01.002, hesalite crystal. Complete with box and warranty card.",
        price: 115000,
        currency: "MXN",
        category: "WATCHES",
        postType: "PRODUCT",
        condition: "LIKE_NEW",
        brand: "Omega",
        location: "Mexico City",
        userId: carlos.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1594534475808-b18fc33b045e?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),

    // Sofia's handbags
    prisma.product.create({
      data: {
        title: "Hermes Birkin 30 Togo Gold",
        description:
          "Gold Togo leather with gold hardware. Purchased at Hermes boutique in Paris. Receipt available. Stamp Z (2021).",
        price: 520000,
        currency: "MXN",
        category: "HANDBAGS",
        postType: "PRODUCT",
        condition: "EXCELLENT",
        brand: "Hermes",
        location: "Guadalajara",
        userId: sofia.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Chanel Classic Flap Medium Black Caviar",
        description: "Black caviar leather with silver hardware. Classic flap medium size. Like new condition, used twice.",
        price: 185000,
        currency: "MXN",
        category: "HANDBAGS",
        postType: "PRODUCT",
        condition: "LIKE_NEW",
        brand: "Chanel",
        location: "Guadalajara",
        userId: sofia.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Looking for: Louis Vuitton Capucines MM",
        description: "Searching for a Capucines MM in black or navy. Prefer excellent or better condition. Budget up to 120k MXN.",
        price: 120000,
        currency: "MXN",
        category: "HANDBAGS",
        postType: "FAVOR",
        brand: "Louis Vuitton",
        location: "Guadalajara",
        userId: sofia.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),

    // Diego's cars
    prisma.product.create({
      data: {
        title: "1967 Porsche 911S Coupe",
        description:
          "Matching numbers, fully restored. Irish Green over black leather. 5-speed manual. Concours-quality restoration completed in 2020.",
        price: 4500000,
        currency: "MXN",
        category: "CARS",
        postType: "PRODUCT",
        condition: "EXCELLENT",
        brand: "Porsche",
        location: "Monterrey",
        userId: diego.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800", sortOrder: 0, cloudinaryId: "seed" },
            { url: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=800", sortOrder: 1, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "2022 Mercedes-AMG GT Black Series",
        description:
          "730 HP V8 Biturbo. Only 2,500 km. Full carbon fiber package. Magma Beam Yellow. Factory warranty active.",
        price: 8900000,
        currency: "MXN",
        category: "CARS",
        postType: "PRODUCT",
        condition: "LIKE_NEW",
        brand: "Mercedes-AMG",
        location: "Monterrey",
        userId: diego.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Finder Fee: Ferrari 250 GT SWB",
        description:
          "Client looking for a Ferrari 250 GT SWB. Any condition considered. 50,000 MXN finder fee upon successful acquisition.",
        price: 50000,
        currency: "MXN",
        category: "CARS",
        postType: "FINDER_FEE",
        brand: "Ferrari",
        location: "Monterrey",
        userId: diego.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),

    // Ana's art
    prisma.product.create({
      data: {
        title: 'Rufino Tamayo — "Sandias" Lithograph',
        description:
          'Original lithograph, signed and numbered 45/100. Framed. Certificate of authenticity from Galeria Arvil.',
        price: 350000,
        currency: "MXN",
        category: "ART",
        postType: "PRODUCT",
        condition: "EXCELLENT",
        brand: "Rufino Tamayo",
        location: "Playa del Carmen",
        userId: ana.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Gabriel Orozco Mixed Media on Canvas",
        description: "Large-scale mixed media piece (150x200cm). Gallery provenance. Excellent condition.",
        price: 780000,
        currency: "MXN",
        category: "ART",
        postType: "PRODUCT",
        condition: "EXCELLENT",
        brand: "Gabriel Orozco",
        location: "Playa del Carmen",
        userId: ana.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Art Appraisal & Authentication Service",
        description:
          "Professional art authentication and appraisal services. 20+ years experience with Mexican and Latin American contemporary art.",
        price: 15000,
        currency: "MXN",
        category: "SERVICES",
        postType: "PRODUCT",
        location: "Playa del Carmen",
        userId: ana.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),

    // More variety
    prisma.product.create({
      data: {
        title: "Cartier Love Bracelet Yellow Gold",
        description: "Size 17. Yellow gold. Purchased 2022 at Cartier Polanco. Box, papers, screwdriver included.",
        price: 165000,
        currency: "MXN",
        category: "JEWELRY",
        postType: "PRODUCT",
        condition: "LIKE_NEW",
        brand: "Cartier",
        location: "Mexico City",
        userId: sofia.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1515562141589-67f0d569b3f0?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Audemars Piguet Royal Oak 15500ST",
        description: "Blue dial, 41mm. Complete set 2022. Pristine condition.",
        price: 680000,
        currency: "MXN",
        category: "WATCHES",
        postType: "PRODUCT",
        condition: "LIKE_NEW",
        brand: "Audemars Piguet",
        location: "Monterrey",
        userId: diego.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1612817159949-195b6eb9e31a?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Luxury Villa Rental — Tulum Beachfront",
        description:
          "5-bedroom beachfront villa in Tulum. Private pool, chef available. Minimum 3-night stay. Perfect for groups.",
        price: 35000,
        currency: "MXN",
        category: "RENTALS",
        postType: "PRODUCT",
        location: "Tulum",
        userId: ana.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "42ft Sailing Yacht — Weekend Charter",
        description:
          "Beautiful 42ft sailing yacht available for weekend charters from Puerto Vallarta. Captain and crew included.",
        price: 85000,
        currency: "MXN",
        category: "BOATS",
        postType: "PRODUCT",
        condition: "GOOD",
        location: "Puerto Vallarta",
        userId: diego.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1540946485063-a40da27545f8?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Looking for: Tiffany & Co. Jean Schlumberger",
        description: "Searching for a Jean Schlumberger piece — Sixteen Stone ring or Bird on a Rock brooch. Budget flexible.",
        price: 200000,
        currency: "MXN",
        category: "JEWELRY",
        postType: "FAVOR",
        brand: "Tiffany & Co.",
        location: "Guadalajara",
        userId: sofia.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        title: "Personal Shopper — Luxury Fashion",
        description:
          "Personal shopping service for luxury fashion in Mexico City. Access to private sales and pre-releases at top boutiques.",
        price: 25000,
        currency: "MXN",
        category: "SERVICES",
        postType: "PRODUCT",
        location: "Mexico City",
        userId: sofia.id,
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800", sortOrder: 0, cloudinaryId: "seed" },
          ],
        },
      },
    }),
  ]);

  console.log(`Created ${products.length} products`);

  // Create some likes
  await prisma.like.createMany({
    data: [
      { userId: sofia.id, productId: products[0].id },
      { userId: diego.id, productId: products[0].id },
      { userId: ana.id, productId: products[1].id },
      { userId: carlos.id, productId: products[3].id },
      { userId: diego.id, productId: products[3].id },
      { userId: carlos.id, productId: products[10].id },
      { userId: sofia.id, productId: products[6].id },
    ],
  });
  console.log("Created likes");

  // Create invite codes
  await prisma.inviteCode.createMany({
    data: Array.from({ length: 10 }, (_, i) => ({
      code: `TROVA${String(i + 1).padStart(3, "0")}`,
      createdById: admin.id,
    })),
  });
  console.log("Created 10 invite codes");

  // Create a message thread
  const thread = await prisma.messageThread.create({
    data: {
      productId: products[0].id,
      buyerId: sofia.id,
      sellerId: carlos.id,
      messages: {
        create: [
          {
            senderId: sofia.id,
            content: "Hi Carlos! Is this Submariner still available?",
          },
          {
            senderId: carlos.id,
            content: "Yes it is! Would you like to see more photos?",
          },
          {
            senderId: sofia.id,
            content: "Yes please! And is the price negotiable?",
          },
        ],
      },
    },
  });
  console.log("Created sample message thread");

  // Create a sample transaction
  await prisma.transaction.create({
    data: {
      threadId: thread.id,
      productId: products[0].id,
      buyerId: sofia.id,
      sellerId: carlos.id,
      offeredPrice: 270000,
      currency: "MXN",
      status: "OFFER_MADE",
      statusLogs: {
        create: [
          { fromStatus: "NEW", toStatus: "OFFER_MADE", note: "Offer submitted", changedBy: sofia.id },
        ],
      },
    },
  });
  console.log("Created sample transaction");

  console.log("\nSeed complete!");
  console.log(`  ${users.length} users (password: ${DEV_PASSWORD})`);
  console.log(`  ${products.length} products`);
  console.log(`  10 invite codes (TROVA001 - TROVA010)`);
  console.log(`  1 transaction`);
  console.log(`  1 message thread with 3 messages`);
  console.log("\nLogin with any of these emails:");
  console.log("  admin@trova.mx / carlos@trova.mx / sofia@trova.mx / diego@trova.mx / ana@trova.mx");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
