// Everything course-specific that the app engine needs. The engine files read only this.
// To start a new course from this engine: copy app/, then edit this file.
export default {
	title: 'Docker',
	// lines of the pixel title on the home page (letters A–Z, digits and spaces)
	pixel: ['DOCKER'],
	tagline: 'From your code to a small, safe image and a running service',
	// number of lessons the outline must have (checked by the tests)
	lessons: 87,
	// the section heading that becomes a writing card
	noteHeading: 'Container note',
	kitName: 'Work kit',
	kitLede: 'Each module adds one tool to your work kit, most of them real files for your service at work.',
	// folder the learner cloned the course into, for the "run it" box
	repoDir: 'docker-course',
	// localStorage key prefix (keeps two courses on one browser apart)
	storage: 'dk',
	cardTypes: [
		['Watch', 'A short video for the lesson.', 'w'],
		['Read', 'The key points, with the full lesson text one tap away.', 'r'],
		['Try', 'Commands to run on the practice service, then what you should see.', 't'],
		['Check it', 'Paste your Dockerfile or Compose file and get line-by-line feedback.', 'k'],
		['At work', 'The same move on your own service, safely.', 'e'],
		['Check', 'The lesson questions, answer hidden until you ask.', 'c'],
		['Write', 'Your notes for the service container record, kept here.', 'n']
	]
};
