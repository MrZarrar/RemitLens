// Invented demonstration data. Benchmarks are dated reference context, never live rates.
export const sampleBenchmarks = {
  border: { rate: 156.25, date: "2026-11-26", source: "DVB border market report" },
  bankWorker: { rate: 136, date: "2026-11-28", source: "Myanma Tourism Bank" },
};

export const sampleProposal = {
  date: "2026-11-22", broker: "Market", bahtPaid: 6000, fee: 0,
  kyatPromised: 852000, kyatReceived: 852000,
  confidence: {
    date: "high", broker: "high", bahtPaid: "high", fee: "high",
    kyatPromised: "high", kyatReceived: "low",
  },
} as const;

export const samplePassbookEntries = [
  { date: "2026-11-03", broker: "Market", bahtPaid: 5000, fee: 0, kyatPromised: 725000, kyatReceived: 725000 },
  { date: "2026-11-07", broker: "Shop near work", bahtPaid: 4000, fee: 50, kyatPromised: 560000, kyatReceived: 556000 },
  { date: "2026-11-12", broker: "Market", bahtPaid: 6000, fee: 0, kyatPromised: 870000, kyatReceived: 870000 },
  { date: "2026-11-17", broker: "LINE agent", bahtPaid: 3000, fee: 0, kyatPromised: 432000, kyatReceived: 414000 },
  { date: "2026-11-21", broker: "Market", bahtPaid: 5000, fee: 0, kyatPromised: 730000, kyatReceived: 730000 },
];

export const sampleCommunityBrokers = [
  { key: "broker-a", label: "Broker A", medianRate: 146.2, workers: 12, reports: 21, firstDate: "2026-11-02", lastDate: "2026-11-26" },
  { key: "broker-b", label: "Broker B", medianRate: 144.8, workers: 9, reports: 14, firstDate: "2026-11-02", lastDate: "2026-11-26" },
  { key: "broker-c", label: "Broker C", medianRate: 141.5, workers: 6, reports: 9, firstDate: "2026-11-02", lastDate: "2026-11-26" },
  { key: "broker-d", label: "Broker D", medianRate: 138.9, workers: 5, reports: 6, firstDate: "2026-11-02", lastDate: "2026-11-26" },
  { key: "broker-e", label: "Broker E", medianRate: 143.0, workers: 4, reports: 4, firstDate: "2026-11-02", lastDate: "2026-11-26" },
];

export const COMMUNITY_BROKERS = sampleCommunityBrokers.map(({ key, label }) => ({ key, label }));
