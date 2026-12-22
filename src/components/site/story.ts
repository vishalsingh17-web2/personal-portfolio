// The desktop page's own words. Every claim here comes from portfolio-data.ts, which holds the full
// lists shown in the dialogs; keys match the company or project names there.
export interface Story { title: string; text: string }

export const work: Record<string, { lead: string; sequence?: string; stories: Story[] }> = {
  'Best Buy': {
    lead: 'I build features for the React Native app that millions of Best Buy customers use.',
    sequence: 'event',
    stories: [
      { title: 'Events that land in your calendar', text: 'Save an event in the app and it goes into your phone’s own calendar, reminder included. I took it from requirements to production, with the native side in Swift and Kotlin.' },
      { title: 'A logout that really logs out', text: 'Old session data was hanging around. I fixed the handoff between native code and JavaScript, so guests and signed-in shoppers only ever see their own data.' },
      { title: 'Saved items that stay saved', text: 'The list sometimes disagreed with itself. I traced it to failing GraphQL queries and fixed how the cache resets.' },
    ],
  },
  'Affinsys AI': {
    lead: 'I led React Native apps from an empty folder to release, for several clients.',
    sequence: 'layers',
    stories: [
      { title: 'Forms in 60% less time', text: 'I built Project Autogen. The backend describes a form in JSON, and the app snaps it together from ready-made parts.' },
      { title: 'Payments that fail politely', text: 'When a payment breaks, the app knows what went wrong and can try again.' },
      { title: 'Releases without the chores', text: 'GitHub Actions and Fastlane took over our manual Android release steps.' },
      { title: 'Apps that are hard to tamper with', text: 'Frida detection and SSL pinning guard the production builds.' },
    ],
  },
  TreeVed: { lead: 'Four months of new Flutter screens and fixes, in a codebase somebody else had started.', stories: [] },
  Cruv: { lead: 'Flutter screens matched to the design, pixel for pixel, with the heavy work moved off the main thread so they stayed smooth.', stories: [] },
}

export const projectStory: Record<string, { image: string; short: string; text: string }> = {
  'Cloud Storage': { image: 'storage', short: 'my cloud drive', text: 'My own cloud drive. Its first server was a spare Android phone.' },
  'Personal Finance dashboard': { image: 'finance', short: 'the dashboard', text: 'It reads the emails and statements your bank sends, sorts every transaction and draws the charts.' },
  'Fall Detection System': { image: 'fall', short: 'fall detection', text: 'A phone that notices when you fall, with 99.25% accuracy.' },
  'IoT Smart Farming': { image: 'farm', short: 'the farm', text: 'Check the soil and switch on the water pump, from an app.' },
  'Chat Application': { image: 'chat', short: 'the chat', text: 'Group chat in real time, emojis very much included.' },
}
