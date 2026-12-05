export interface NavItem {
  /** id of the section element the link scrolls to. */
  id: string;
  label: string;
}

export const navItems: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'courses', label: 'Courses' },
  { id: 'journey', label: 'Training Journey' },
  { id: 'vehicles', label: 'Our Cars' },
  { id: 'rto', label: 'RTO Services' },
  { id: 'faq', label: 'FAQs' },
  { id: 'contact', label: 'Contact' },
];
