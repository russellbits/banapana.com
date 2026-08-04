import { extractDescription } from "storybook/internal/csf-tools";

export const SITE_INFO = {
  title: "Banapana!",
  slogan: "Our Minds on Media",
  featured_article: "the-ghost-in-the-ledger",
  description: "If Marshall McLuhan was right... then media are the technologies that extend human senses and abilities. A problem with McLuhan's idea is that it was a common understanding that human beings have five senses. Most neurologists today will tell you that we have more on the order of thirty-five senses. We are extending those sense as well. Tune in here and I will tell you what I see in the intersection of cognitive science and technology."
}

export const SECTIONS = {
  'fabertising': {
    section_label: 'Fabertising',
    section_hexColor: '#E042E0',
    section_color: '224, 66, 224',
    section_color_dark: '119, 21, 119, 1',
    section_gradient: 'linear-gradient(145deg,rgba(224, 66, 224, 1) 0%, rgba(119, 21, 119, 1) 100%)',
    section_svgFile: 'fabertising',
  },
  'its_thinking': {
    section_label: "It's Thinking",
    section_hexColor: '#5EC035',
    section_color: '94, 192, 53',
    section_color_dark: '45, 106, 19',
    section_gradient: 'linear-gradient(145deg,rgba(94, 192, 53, 1) 0%, rgba(45, 106, 19, 1) 100%)',
    section_svgFile: 'its-thinking',
  },
  'mind_control': {
    section_label: 'Mind Control',
    section_hexColor: '#3AB7F4',
    section_color: '58, 183, 244',
    section_color_dark: '20, 84, 115',
    section_gradient: 'linear-gradient(145deg,rgba(58, 183, 244, 1) 0%, rgba(20, 84, 115, 1) 100%)',
    section_svgFile: 'mind-control'
  },
  'made_you_look': {
    section_label: 'Made You Look',
    section_hexColor: '#7645AF',
    section_color: '118, 69, 175',
    section_color_dark: '70, 28, 119',
    section_gradient: 'linear-gradient(145deg,rgba(118, 69, 175, 1) 0%, rgba(70, 28, 119, 1) 100%)',
    section_svgFile: 'made-you-look'
  },
  'design_science': {
    section_label: 'Design Science',
    section_hexColor: '#EBAF00',
    section_color: '235, 175, 0',
    section_color_dark: '119, 74, 21',
    section_gradient: 'linear-gradient(145deg,rgba(235, 175, 0, 1) 0%, rgba(119, 74, 21) 100%)',
    section_svgFile: 'design-science'
  },
  'social_butterfly': {
    section_label: 'Social Butterfly',
    section_hexColor: '#66CCA0',
    section_color: '102, 204, 160',
    section_color_dark: '25, 107, 72',
    section_gradient: 'linear-gradient(145deg,rgba(102, 204, 160, 1) 0%, rgba(25, 107, 72) 100%)',
    section_svgFile: 'social-butterfly'
  },
  'banapana': {
    section_label: 'Banapana',
    section_hexColor: '#5EC035',
    section_color: '94, 192, 53',
    section_color_dark: '45, 106, 19',
    section_gradient: 'linear-gradient(145deg,rgba(94, 192, 53, 1) 0%, rgba(45, 106, 19, 1) 100%)',
    section_svgFile: 'banapana'
  }
};

export const DEFAULT_SECTION = {
  section_label: 'Banapana',
  section_hexColor: '#5EC035',
  section_color: '94, 192, 53',
  section_color_dark: '45, 106, 19',
  section_gradient: 'linear-gradient(145deg,rgba(94, 192, 53, 1) 0%, rgba(45, 106, 19, 1) 100%)',
  section_svgFile: 'banapana'
};

export function get_section_properties(name) {
  return SECTIONS[name] ?? DEFAULT_SECTION;
}
