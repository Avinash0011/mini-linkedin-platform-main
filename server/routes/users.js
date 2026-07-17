const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Test route to verify router is working
router.get("/test", (req, res) => {
  res.json({
    message: "Users router is working!",
    timestamp: new Date().toISOString(),
  });
});

// Get all users (for testing)
router.get("/", async (req, res) => {
  try {
    const users = await User.find({}).select("-__v");
    res.json({
      message: "Users fetched successfully",
      count: users.length,
      users: users,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: error.message });
  }
});

router.get("/search", async (req, res) => {
  try {
    const { q } = req.query;

    // console.log("User search query:", q); // Debug log

    if (!q || q.trim().length < 2) {
      return res.json([]);
    }

    const searchQuery = q.trim();
    // console.log("Searching for users with name containing:", searchQuery);

    // Search users by name (case-insensitive)
    const users = await User.find({
      name: { $regex: searchQuery, $options: "i" },
    })
      .select("firebaseUid name headline bio profilePicture")
      .limit(10);

    // console.log(`Found ${users.length} users:`, users.map((u) => u.name));
    res.json(users);
  } catch (error) {
    console.error("Error searching users:", error);
    res.status(500).json({ message: "Failed to search users" });
  }
});

// Debug route for temporary use
// This route is for debugging purposes only and should not be used in production
router.get("/debug/all", async (req, res) => {
  try {
    const users = await User.find({}).select("name firebaseUid").limit(5);
    // console.log("All users in database:", users);
    res.json({
      count: users.length,
      users: users,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

// Get user profile
router.get("/:firebaseUid", async (req, res) => {
  try {
    console.log("GET user request for firebaseUid:", req.params.firebaseUid);
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) {
      console.log("User not found in database:", req.params.firebaseUid);
      // Return a minimal user object to prevent 404 errors
      // The frontend should handle this case and create the full profile
      return res.status(200).json({
        firebaseUid: req.params.firebaseUid,
        email: "",
        name: "",
        bio: "",
        headline: "",
        profilePicture: "",
        isProfileComplete: false,
        _temp: true // Flag to indicate this is a temporary user
      });
    }

    console.log("User found:", user.firebaseUid);
    res.json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ message: error.message });
  }
});

// Create or update user profile
router.post("/", async (req, res) => {
  try {
    const { firebaseUid, email, name, bio, headline, profilePicture } =
      req.body;

    console.log("User creation request:", { firebaseUid, email, name });

    let user = await User.findOne({ firebaseUid });

    if (user) {
      // Update existing user
      user.name = name || user.name;
      user.email = email || user.email;
      user.bio = bio !== undefined ? bio : user.bio;
      user.headline = headline !== undefined ? headline : user.headline;
      user.profilePicture =
        profilePicture !== undefined ? profilePicture : user.profilePicture;

      await user.save();
      console.log("User updated successfully:", user.firebaseUid);
    } else {
      // Check if user exists by email (for migration purposes)
      const existingByEmail = await User.findOne({ email });
      if (existingByEmail) {
        // Update existing user with new firebaseUid
        existingByEmail.firebaseUid = firebaseUid;
        existingByEmail.name = name || existingByEmail.name;
        existingByEmail.bio = bio !== undefined ? bio : existingByEmail.bio;
        existingByEmail.headline = headline !== undefined ? headline : existingByEmail.headline;
        existingByEmail.profilePicture =
          profilePicture !== undefined ? profilePicture : existingByEmail.profilePicture;
        
        await existingByEmail.save();
        user = existingByEmail;
        console.log("User updated by email with new firebaseUid:", user.firebaseUid);
      } else {
        // Create new user
        user = new User({
          firebaseUid,
          email,
          name: name || "",
          bio: bio || "",
          headline: headline || "",
          profilePicture: profilePicture || "",
        });
        await user.save();
        console.log("User created successfully:", user.firebaseUid);
      }
    }

    res.status(201).json(user);
  } catch (error) {
    console.error("User creation error:", error);
    if (error.code === 11000) {
      // Duplicate key error
      return res.status(400).json({ message: "User already exists" });
    }
    res.status(400).json({ message: error.message });
  }
});

// Complete profile endpoint
router.post("/complete-profile", async (req, res) => {
  try {
    const { firebaseUid, name, headline, bio, profilePicture } = req.body;

    if (!name || !headline || !bio || !profilePicture) {
      return res.status(400).json({
        message:
          "All fields are required: name, headline, bio, and profile picture",
      });
    }

    const user = await User.findOne({ firebaseUid });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = name;
    user.headline = headline;
    user.bio = bio;
    user.profilePicture = profilePicture;

    await user.save();

    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update user profile
router.put("/:firebaseUid", async (req, res) => {
  try {
    const { firebaseUid } = req.params;
    const updates = req.body;

    const user = await User.findOne({ firebaseUid });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update fields
    Object.keys(updates).forEach((key) => {
      if (updates[key] !== undefined) {
        user[key] = updates[key];
      }
    });

    await user.save();
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
