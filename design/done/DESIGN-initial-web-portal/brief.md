# DESIGN: Initial Web Portal
This will be the initial implementation of a web presence for synthecene. This 
will be a single-page angular app built using Material.

Keep this simple

## Domain Layout
The locations all go to the same place:
* synthecene.ai
* www.synthecene.ai
* synthecene.com
* www.synthecene.com

The page will be HTTPS only with any HTTP requested redirected to http://synthecene.ai

There will eventually be an additional domain for:

* deck.synthecene.ai

## Site Layout

* /
* /about
* /products
* /products/synthedeck
* /contact

## Style Guide

Fonts: Inter, system-ui, -apple-system, Roboto, sans-serif
Background: White
Colors: Off-blacks and grays for text

## Page Layout


### Navigation
At the top, horizontal:
* Left Justified: (logo-S)ynthecene
* Right Justified: About Products Contact
When in those page, bold to show where you are.

horizontal bar separates the content section

### Home Page

centered, vertically aligned:
* logo
* Sythecene
* AI accelerating good for the planet

### About Page

* What we are for - We believe that AI has reached a point where it is capable of making a profound
difference in the quality of life for humans and the health of our planet. The 
systems and tools we build at Synthecene are intended to accelerate research and 
development in the fields that will bring about a better world.

* The company - Synthecene LLC was founded in 2026. 

### Product Page

* synth - a coding harness that enables humans to bring their taste and expertise to swarms of SoTA agents
* synthdeck - a human-centered portal for working with your agent swarms
* synthecene services - a collection of services and tools that agents can use to build and collaborate at the speed of ligth while being safe and human centered by design

Join the waitlist - use a Netlify function

### Contact

General contact
info@synthecene.ai



## Infra
Recommended stack: Host the SPA on Netlify (free tier) and either use a Netlify Function with a Google Service Account (if you want proper API validation/rate-limiting) or point fetch() straight to a Google Apps Script doPost endpoint (if you want zero Google Cloud setup).



