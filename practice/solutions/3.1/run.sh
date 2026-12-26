# The one command that runs notes-api. Module 3 grows it flag by flag.
docker run -d --name notes-web --label course=docker -p 127.0.0.1:4440:8080 dockercourse/notes-api:run
