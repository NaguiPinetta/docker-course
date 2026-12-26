# Key points · 14.4 Tags from Git

## What this lesson covers
at: why image tags in CI come from Git and are never typed by hand
The tags a pipeline makes from a commit, branch, pull request and version tag, docker/metadata-action, labels, and why latest alone is not enough.

## A label printed by the system
at: Think of the label on a box leaving a warehouse
A traceable label is printed from the order, never written by hand.

## Derive, do not type
at: An image **tag** is that label
A hand-typed tag depends on memory. In CI the facts are in Git, so the pipeline derives the tags from them.

## One commit, one tag
at: The first row is the one to rely on
sha- plus 7 characters points to exactly one commit. A branch tag moves with every push; a version tag is made once.

## metadata-action
at: does this work. It reads the Git event of the run
It prints tags and labels from the Git event. type=sha, type=ref and type=semver turn v1.2.3 into 1.2.3 and 1.2.

## Rules that do not match
at: A rule that does not match the event produces nothing
A branch push makes no 0.1.0. A pull request makes only pr-42 and the commit tag.

## latest
at: The action adds
By default latest comes on version-tag events. Our policy does not push it, so the workflow sets flavor: latest=false: latest says nothing about the code.

## Labels
at: The same action prints OCI labels
The commit is a label inside the image, so docker image inspect tells you where it came from even without the tag.

## A release is a Git tag
at: A version tag is made by a person, in Git.
git tag v0.1.0 and push it. The pipeline reacts; nobody edits a version into the workflow.

## Why it matters
at: The commit tag and the label lead back to one exact commit
You can say what is running, nothing depends on memory, rollback is a name, and latest alone hides everything.

## On your service
at: Read; do not push anything.
Look at today's tags and labels and how a release happens.
