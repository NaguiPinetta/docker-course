# The one command that runs notes-api. Module 3 grows it flag by flag.
docker run -d --name notes-web --label course=docker --restart unless-stopped --env-file notes.env -p 127.0.0.1:4440:9090 dockercourse/notes-api:run
