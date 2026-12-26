# Lesson 15.4 solution: a Nomad job for notes-api. The digest is an example; use your own. Never submitted here.
job "notes-api" {
  datacenters = ["dc1"]
  type        = "service"

  group "api" {
    count = 2

    network {
      port "http" {
        to = 8080
      }
    }

    update {
      max_parallel     = 1
      health_check     = "checks"
      min_healthy_time = "10s"
      healthy_deadline = "2m"
      auto_revert      = true
    }

    service {
      name     = "notes-api"
      port     = "http"
      provider = "nomad" # without this line the service is registered in Consul, which must then be running

      check {
        type     = "http"
        path     = "/health"
        interval = "5s"
        timeout  = "2s"
      }
    }

    task "api" {
      driver = "docker"

      config {
        image = "registry.example.com/notes-api@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
        ports = ["http"]
      }

      env {
        PORT = "8080"
      }

      resources {
        cpu    = 200
        memory = 128
      }
    }
  }
}
