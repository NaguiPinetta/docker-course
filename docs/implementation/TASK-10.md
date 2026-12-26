# TASK-10: Safer build steps

The owner approved these fixes on 23 Dec after a scan for ways to inject content into the course repos.

1. Pin every action in .github/workflows to a full commit ID, with the version in a comment. A tag can be moved.
2. Check the SHA-256 of the gitleaks download before unpacking it.
3. Give the Pages publishing rights (pages: write, id-token: write) to the deploy job only. The build job runs npm
   packages and gets read access only.
4. Move upload-pages-artifact from v3 to v4.0.0, because v3 calls another action by tag.

Done when the tests pass, the workflow files parse, and the publish guard and gitleaks find nothing.
