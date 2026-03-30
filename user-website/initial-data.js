// Initial sample data for Varsha Agro (loads into LocalStorage)
const INITIAL_DATA = {
  sheds: [
    { id: 1, name: 'Shed A', capacity: 5000 },
    { id: 2, name: 'Shed B', capacity: 5000 },
    { id: 3, name: 'Shed C', capacity: 5000 }
  ],
  batches: [
    { id: 1, shedId: 1, name: 'Batch A1', birdCount: 4800, startDate: '2024-01-15', status: 'laying' },
    { id: 2, shedId: 2, name: 'Batch B1', birdCount: 4750, startDate: '2024-01-20', status: 'laying' },
    { id: 3, shedId: 3, name: 'Batch C1', birdCount: 4850, startDate: '2024-01-18', status: 'laying' }
  ],
  dailyData: {} // Populated by app with eggs/feed etc.
};

