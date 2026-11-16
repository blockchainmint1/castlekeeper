export const CUSTOM_CATEGORY = "Custom additions";
export const EXTRA_FEATURES = [
  { category: "Water & power", names: ["Private well", "Septic system", "Water softener", "Whole-home water filter", "Sump pump", "Backup generator", "Solar panels", "Home battery", "EV charger"] },
  { category: "Outdoors & grounds", names: ["Hot tub", "Outdoor kitchen", "Pond or water feature", "Greenhouse", "Barn or workshop", "Storage shed", "Automatic driveway gate", "Retaining walls", "Private driveway", "Rainwater collection"] },
  { category: "Inside the castle", names: ["Fireplace and chimney", "Wood-burning stove", "Whole-home humidifier", "Dehumidifier", "Central vacuum", "Security cameras", "Smart-home equipment", "Home elevator"] },
];
export const itemNameKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
export function customNameAvailable(name: string, items: { name: string }[]) {
  return name.trim().length > 0 && !items.some((item) => itemNameKey(item.name) === itemNameKey(name));
}