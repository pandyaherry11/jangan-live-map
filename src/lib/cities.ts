export interface JoinCity {
  id: string;
  name: string;
  hi: string;
  state: string;
}

export const JOIN_CITIES: JoinCity[] = [
  { id: 'delhi', name: 'Delhi', hi: 'दिल्ली', state: 'Delhi NCR' },
  { id: 'mumbai', name: 'Mumbai', hi: 'मुंबई', state: 'Maharashtra' },
  { id: 'bengaluru', name: 'Bengaluru', hi: 'बेंगलुरु', state: 'Karnataka' },
  { id: 'hyderabad', name: 'Hyderabad', hi: 'हैदराबाद', state: 'Telangana' },
  { id: 'chennai', name: 'Chennai', hi: 'चेन्नई', state: 'Tamil Nadu' },
  { id: 'kolkata', name: 'Kolkata', hi: 'कोलकाता', state: 'West Bengal' },
  { id: 'pune', name: 'Pune', hi: 'पुणे', state: 'Maharashtra' },
  { id: 'ahmedabad', name: 'Ahmedabad', hi: 'अहमदाबाद', state: 'Gujarat' },
  { id: 'jaipur', name: 'Jaipur', hi: 'जयपुर', state: 'Rajasthan' },
  { id: 'lucknow', name: 'Lucknow', hi: 'लखनऊ', state: 'Uttar Pradesh' },
  { id: 'surat', name: 'Surat', hi: 'सूरत', state: 'Gujarat' },
  { id: 'indore', name: 'Indore', hi: 'इंदौर', state: 'Madhya Pradesh' },
];

export const DEMO_CIRCLES = [
  { code: 'PARIVAR', name: 'Parivar', emoji: '👨‍👩‍👧‍👦', city: 'Delhi' },
  { code: 'DOST11', name: 'Dost Gang', emoji: '🎉', city: 'Mumbai' },
];
