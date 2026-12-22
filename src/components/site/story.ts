// The desktop page's own words. Every claim here comes from portfolio-data.ts, which holds the full
// lists shown in the dialogs; keys match the company or project names there.
// Each story names the Blender sequence in blender/build_scenes.py that acts it out.
export interface Story { title: string; text: string; scene: string }

export const work: Record<string, { lead: string; stories: Story[] }> = {
  'Best Buy': {
    lead: 'I build features for the React Native app that millions of Best Buy customers use.',
    stories: [
      { scene: 'calendar', title: 'Events that land in your calendar', text: 'Save an event in the app and it drops into your own calendar, and a reminder rings when it is due. I took it from requirements to production, with the native side in Swift and Kotlin.' },
      { scene: 'session', title: 'A logout that really logs out', text: 'Old session data was hanging around after logout. I fixed the handoff between native code and JavaScript, so guests and signed-in shoppers only ever see their own data.' },
      { scene: 'saved', title: 'Saved items that stay saved', text: 'The app and the server sometimes disagreed about what you had saved. I traced it to failing GraphQL queries and fixed how the cache resets, so the two match.' },
      { scene: 'faster', title: 'Less time on the clock', text: 'I work on performance too: finding what slows the app down and bringing the wait down.' },
      { scene: 'flagged', title: 'Problems that reach the right people', text: 'When I spot a problem I flag it, explain it, and take it to the teams who need to know.' },
      { scene: 'together', title: 'At home in more than one team', text: 'I adapt to whichever team the work needs. With product, QA and backend I cleared up what guest users should get before anyone started building.' },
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
