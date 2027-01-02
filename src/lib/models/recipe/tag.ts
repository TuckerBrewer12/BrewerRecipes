/** Every tag a recipe can be given automatically. Edit this list freely. People can still type any tag they like. */
export const TAG_BANK = {
  "Main ingredient": [
    "Beef", "Chicken", "Turkey", "Pork", "Ham", "Sausage", "Seafood", "Eggs", "Cheese", "Beans", "Pasta", "Rice", "Potatoes", "Corn", "Tomatoes", "Mushrooms", "Vegetables",
  ],
  Flavor: [
    "Apple", "Banana", "Berries", "Cherry", "Lemon", "Orange", "Peach", "Pineapple", "Pumpkin", "Coconut", "Chocolate", "Caramel", "Peanut butter", "Nuts", "Cinnamon", "Spicy",
  ],
  "Kind of dish": [
    "Casserole", "Stew", "Chili", "Sandwich", "Pizza", "Tacos", "Dip", "Sauce", "Stuffing", "Pickles", "Jam", "Pie", "Cake", "Cookies", "Brownies and bars", "Candy", "Pudding",
    "Ice cream", "Muffins", "Biscuits", "Pancakes",
  ],
  "How it's made": ["No bake", "Slow cooker", "Grilled", "Fried", "One pot"],
  Occasion: ["Christmas", "Thanksgiving", "Easter", "Birthday", "Cookout", "Potluck"],
  "Good for": ["Quick", "Make ahead", "Feeds a crowd", "Vegetarian"],
  Style: ["Southern", "Cajun", "Mexican", "Italian", "Chinese"],
} as const;

export const TAGS = Object.values(TAG_BANK).flat();
