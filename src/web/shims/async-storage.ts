/** Browser stand-in for @react-native-async-storage/async-storage (redux-persist storage): localStorage. */
const AsyncStorage = {
  getItem: async (key: string) => window.localStorage.getItem(key),
  setItem: async (key: string, value: string) => window.localStorage.setItem(key, value),
  removeItem: async (key: string) => window.localStorage.removeItem(key),
  clear: async () => window.localStorage.clear(),
  getAllKeys: async () => Object.keys(window.localStorage),
};

export default AsyncStorage;
