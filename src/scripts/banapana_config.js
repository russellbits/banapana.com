export const SITE_INFO = {
  title: "Banapana!",
  slogan: "Our Minds on Media",
  featured_article: "the-ghost-in-the-ledger"
}

export const SECTIONS = {
  'fabertising': {
    section_label: 'Fabertising',
    section_hexColor: '#E042E0',
    section_color: '224, 66, 224',
    section_svgFile: 'fabertising'
  },
  'its_thinking': {
    section_label: "It's Thinking",
    section_hexColor: '#5EC035',
    section_color: '94, 192, 53',
    section_svgFile: 'its-thinking'
  },
  'mind_control': {
    section_label: 'Mind Control',
    section_hexColor: '#3AB7F4',
    section_color: '58, 183, 244',
    section_svgFile: 'mind-control'
  },
  'made_you_look': {
    section_label: 'Made You Look',
    section_hexColor: '#7645AF',
    section_color: '118, 69, 175',
    section_svgFile: 'made-you-look'
  },
  'design_science': {
    section_label: 'Design Science',
    section_hexColor: '#EBAF00',
    section_color: '235, 175, 0',
    section_svgFile: 'design-science'
  },
  'social_butterfly': {
    section_label: 'Social Butterfly',
    section_hexColor: '#66CCA0',
    section_color: '102, 204, 160',
    section_svgFile: 'social-butterfly'
  },
  'banapana': {
    section_label: 'Banapana',
    section_hexColor: '#5EC035',
    section_color: '94, 192, 53',
    section_svgFile: 'banapana'
  }
};

export const DEFAULT_SECTION = {
  section_label: 'Banapana',
  section_hexColor: '#5EC035',
  section_color: '94, 192, 53',
  section_svgFile: 'banapana'
};

export function get_section_properties(name) {
  return SECTIONS[name] ?? DEFAULT_SECTION;
}
