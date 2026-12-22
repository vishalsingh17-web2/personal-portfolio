// The desktop page's own words. Every claim here comes from portfolio-data.ts, which holds the full
// lists shown in the dialogs; keys match the company or project names there.
// Each story names the Blender sequence in blender/build_scenes.py that acts it out.
export interface Story { title: string; text: string; scene: string }

export const work: Record<string, { lead: string; stories: Story[] }> = {
  'Best Buy': {
    lead: 'I build features for the Best Buy app, which serves more than 50 million users.',
    stories: [
      { scene: 'live', title: 'Deals that update as they happen', text: 'I built Live Activities and Dynamic Island support for Drops and Deals, so shoppers can follow one without opening the app.' },
      { scene: 'calendar', title: 'Events in your own calendar', text: 'Save an event in the app and it goes into your phone’s calendar, with a reminder. I wrote the native side for iOS and Android.' },
      { scene: 'faster', title: 'Faster, and lighter on the phone', text: 'I cut load times and unnecessary re-renders, and worked on memory, CPU and battery use.' },
      { scene: 'query', title: 'Only the data a screen needs', text: 'I write and tune GraphQL queries so the app stops fetching things it will not show.' },
      { scene: 'flagged', title: 'Raising problems early', text: 'When I spot a problem I flag it, explain it, and work through it with product, QA or backend.' },
      { scene: 'agents', title: 'AI agents for routine work', text: 'I design and deploy agent workflows that help developers troubleshoot and take over everyday engineering tasks.' },
    ],
  },
  'Affinsys AI': {
    lead: 'I led React Native apps from an empty folder to release, for several clients.',
    stories: [
      { scene: 'forms', title: 'Forms in 60% less time', text: 'I built Project Autogen. The backend describes a form in JSON, and the app builds it from ready-made parts, line by line.' },
      { scene: 'payment', title: 'Payments that get a second try', text: 'When a payment fails, the app knows what went wrong and can try again, instead of leaving you stuck.' },
      { scene: 'release', title: 'One push, and it ships', text: 'GitHub Actions and Fastlane took over our manual Android release steps. Start it, and the rest follows.' },
      { scene: 'locked', title: 'Apps that are hard to tamper with', text: 'Frida detection and SSL pinning keep the production builds locked.' },
    ],
  },
  TreeVed: { lead: 'Four months of new Flutter screens and fixes, in a codebase somebody else had started.', stories: [] },
  Cruv: { lead: 'Flutter screens matched to the design, pixel for pixel, with the heavy work moved off the main thread so they stayed smooth.', stories: [] },
}

export const projectStory: Record<string, { image: string; short: string; text: string; light?: boolean }> = {
  'Cloud Storage': { image: 'storage', light: true, short: 'my cloud drive', text: 'My own cloud drive. Its first server was a spare Android phone.' },
  'Personal Finance dashboard': { image: 'finance', short: 'the dashboard', text: 'It reads the emails and statements your bank sends, sorts every transaction and draws the charts.' },
  'Fall Detection System': { image: 'fall', short: 'fall detection', text: 'It reads a phone’s motion sensors and knows a fall from a walk, with 99.25% accuracy.' },
  'IoT Smart Farming': { image: 'farm', light: true, short: 'the farm', text: 'Check the soil and switch on the water pump, from an app.' },
  'Chat Application': { image: 'chat', short: 'the chat', text: 'Group chat in real time, minus the string. Emojis very much included.' },
}
