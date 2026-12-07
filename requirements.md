# Software Requirement Specification - SRS
## Purpose and Overview

WaterYouPrompting is a chrome extension which which dissuades users from using AI for easy tasks. This extension works on Claude, Gemeni and ChatGPT. If the software deems your question easy, then it will popup after you press enter, but before the Ai is prompted. This popup gives you the option of searching your question on Dogpile, an AI-free search engine, or to continue with the AI. Furthermore, the extension, when clicked on at the top right, will give the user a summary of how much water was saved by using the extension. 

## Scope

This extension will: 
* work on chrome only
* stop users momentarily to pick between searching on Dogpile or using AI
* provide a summary of average AI usage
* provide an average of water saved

## Out-of-Scope
This extension will not:
* provide an exact measurment of water usage
* work on regular google search bar


## System requirements
* Detect prompt submission on ChatGPT, Gemeni and Claude
* Chrome extension manifest V3
* Classify each prompt as EASY or HARD using TF-IDF and Logistic regression models from scikit-learn
* 'vectorizer.json' to turns text into numbers
* 'model_coefficients.json' to turns numbers into EASY or HARD 
* stores locally

## User requirements
* Download the Chrome extension
* Enable the extension

## Functional Requirements
* Runs as a Chrome extension using Manifest V3
* Detects when a prompt is submitted on ChatGPT, Gemeni or Claude
* Classifies each prompt as "easy to search" or "needs AI" using the TF-IDF + Logistic Regression model
* Loads the model from vectorizer.json and model_coefficients.json
* Shows a nudge only when a prompt is classified as easy
* Offers two actions in the nudge: search on Dogpile instead, or continue with AI
* Never blocks or delays prompts classified as hard
* Stores the user's choices in local browser storage only
* Requests only the minimum permissions (ChatGPT, Gemeni and Claude domain access and storage)
* Classifies fast enough that users don't notice a delay
* Shows average water saved based on 

## Non-Functional Requirements
* Classification is fast and unnoticeable
* Clean, readable UI

