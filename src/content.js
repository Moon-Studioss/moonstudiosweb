// All text, links and contact details live here. Search for "TODO" to find placeholders to replace.

export const contact = {
  whatsapp: '918260376033', // country code + number, digits only
  phone: '+918260376033',
  email: 'moonstudiosdev@gmail.com',
  instagram: 'https://instagram.com/moonstudios', // TODO
}

// side: 'day' = what customers see (shown on the moon's sunlit side), 'night' = what keeps working while the owner sleeps.
// Later: apps go on the day side, admin dashboards and AI automation on the night side.
export const services = [
  {
    side: 'day',
    title: 'Business websites',
    text: 'A fast, clear site that turns a search into a call.',
    points: ['Fast on every phone', 'Your work shown clearly', 'Answers to the questions customers ask', 'Your phone number one tap away'],
  },
  {
    side: 'night',
    title: 'Online stores',
    text: 'A shop that sells for you, day and night.',
    points: ['Product pages and a cart', 'UPI and card payments', 'An order list you can read without training', 'Open around the clock'],
  },
]

// kind: 'Client work' | 'Concept'. href: the live site. Its frame shows the site itself, loaded live (so the site must allow being
// framed), and a mouse resting on it lifts it to the middle to be scrolled and clicked. The old demos' screenshots are in docs/old-work/.
export const projects = [
  {
    name: 'SRC e-solutions',
    business: 'Project builders for engineering students',
    kind: 'Client work',
    text: 'Students pick an idea by plugging a wire into their branch, submit it in three minutes, and track it with a reference code.',
    href: 'https://src-e-solutionss.vercel.app/',
  },
  {
    name: 'Koraput Coffee House',
    business: 'A highland coffee house in Semiliguda, Koraput',
    kind: 'Client work',
    text: 'The menu, the story of coffee in the Eastern Ghats, and directions to the café, with reviews from its regulars.',
    href: 'https://koraputcoffeehouse.vercel.app/',
  },
]

// moon: which phase image marks the step (public/moon/phase-*.png)
export const steps = [
  { moon: 'new', title: 'Talk', text: 'You tell us about your business, your customers, and what the site must do.' },
  { moon: 'crescent', title: 'Design', text: 'You see the look before anything is built, and we change it until it feels right.' },
  { moon: 'half', title: 'Build', text: 'We build it to load fast on a phone and to be easy for you to update.' },
  { moon: 'full', title: 'Launch', text: 'We put it live on your domain, test every page, and stay on call after launch.' },
]

// The Studio page. TODO: read this aloud and change anything that doesn't sound like you.
export const studio = {
  intro: 'Moon Studios is a small web studio. We build fast, clear websites and online stores for businesses that deserve to be found.',
  vision: 'A web where the corner shop, the clinic and the caterer look as good as the biggest brand, and are just as easy to find.',
  beliefs: [
    { moon: 'new', title: 'Light, not noise', text: 'The moon makes no light of its own. It carries yours further. We do the same for your business: your work, your words, shown clearly.' },
    { moon: 'half', title: 'Clear over clever', text: 'A visitor should know what you do and how to reach you in five seconds. We cut everything that gets in the way.' },
    { moon: 'full', title: 'Yours to run', text: 'We build it to be fast on every phone and easy for you to update, and we stay on call after launch.' },
  ],
}
