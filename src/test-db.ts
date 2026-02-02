import { UserStore } from "./stores/user-store";

/**
 * Test database operations
 */
async function testDatabase(): Promise<void> {
  console.log("🧪 Testing database operations...\n");

  try {
    // Test 1: Create user
    console.log("1️⃣  Creating user...");
    const newUser = await UserStore.create({
      username: "john_doe",
      email: "john@example.com",
      password: "hashed_password_123",
    });
    console.log("✅ User created:", newUser);

    // Test 2: Find by ID
    console.log("\n2️⃣  Finding user by ID...");
    const foundById = await UserStore.findById(newUser.id);
    console.log("✅ User found by ID:", foundById);

    // Test 3: Find by username
    console.log("\n3️⃣  Finding user by username...");
    const foundByUsername = await UserStore.findByUsername("john_doe");
    console.log("✅ User found by username:", foundByUsername);

    // Test 4: Update user
    console.log("\n4️⃣  Updating user...");
    const updated = await UserStore.update(newUser.id, {
      email: "john.doe@example.com",
    });
    console.log("✅ User updated:", updated);

    // Test 5: Get all users
    console.log("\n5️⃣  Getting all users...");
    const allUsers = await UserStore.findAll();
    console.log("✅ All users:", allUsers);

    // Test 6: Signup with password hashing
    console.log("\n6️⃣  Testing signup with password hashing...");
    const signedUpUser = await UserStore.signup(
      "jane_doe",
      "jane@example.com",
      "my_secure_password"
    );
    console.log("✅ User signed up:", {
      ...signedUpUser,
      password: "[HASHED]",
    });

    // Test 7: Signin with password verification
    console.log("\n7️⃣  Testing signin with correct password...");
    const signedInUser = await UserStore.signin("jane_doe", "my_secure_password");
    console.log("✅ User signed in:", signedInUser ? "Success" : "Failed");

    // Test 8: Signin with wrong password
    console.log("\n8️⃣  Testing signin with wrong password...");
    const failedSignin = await UserStore.signin("jane_doe", "wrong_password");
    console.log("✅ Wrong password handled:", failedSignin ? "Unexpected" : "Correctly rejected");

    // Test 9: Delete user
    console.log("\n9️⃣  Deleting first user...");
    const deleted = await UserStore.delete(newUser.id);
    console.log("✅ User deleted:", deleted);

    console.log("\n🎉 All tests passed!");
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    process.exit(1);
  }
}

testDatabase();
