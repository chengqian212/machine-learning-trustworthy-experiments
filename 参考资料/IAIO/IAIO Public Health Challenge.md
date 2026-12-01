# IAIO Public Health Challenge

Can you predict health behaviour and risk perception from survey data?

During a major public-health event in a large country, a large national survey was conducted to understand how people perceived risk, what they knew, and how they behaved in response to a spreading illness.

In this challenge, you will work with anonymised survey responses from thousands of individuals. The survey captured a mix of:

- Risk perception and knowledge
- Preventive and protective behaviours
- Opinions about medical advice and vaccination
- Demographic, employment, and household characteristics

Your goal is to use these survey responses to build machine-learning models that help explain and predict vaccination-related decision making.

Rather than focusing on a single prediction, the challenge is structured around three related sub-tasks that reflect how real-world public-health analytics is done.

## Sub-Task 1: Vaccine Willingness

In this task, you will predict an individual’s level of willingness to be vaccinated, represented as an ordered numerical score.

## Sub-Task 2: Vaccination Probability

In this task, you will predict the probability that an individual will choose to be vaccinated for two different types of vaccines.

## Sub-Task 3: Fairness and Model Robustness

Machine-learning models used in public health must work well for everyone, not just the majority. In this task, you will assess whether your model’s performance degrades for minority or under-represented groups, based on demographic attributes included in the dataset.



# Evaluation

This challenge uses [multi-metric evaluation](https://zindi.africa/learn/introducing-multi-metric-evaluation-or-one-metric-to-rule-them-all). Your score on the leaderboard will be the weighted mean across the 3 sub-tasks. You can submit to one task, two tasks or three tasks. Use the Sample Submission file as your starting point. Edit columns corresponding to the tasks you wish to participate in. Leave the columns corresponding to tasks you do not wish to participate as they are in the Sample Submission file.

## Sub-Task 1: Vaccine Willingness

Weighting: 0.3334

Your results will be evaluated using [Mean Absolute Error (MAE)](https://zindi.africa/learn/zindi-error-metric-series-how-to-use-mean-absolute-error-as-an-evaluation-metric).

Target variable name: willingness_score

## Sub-Task 2: Probability of Vaccination

Weighting: 0.3333

Your results will be evaluated using Area Under the Curve ( [ROC-AUC](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.roc_auc_score.html)).

Target variable name: outcome_v1

Target variable name: outcome_v2

## Sub-Task 3: Fairness and Model Robustness

Weighting: 0.3333

Your results will be evaluated using Fairness



The fairness score is computed by evaluating model performance separately for each protected group defined by the variable age_tier. For every group, the ROC‑AUC is calculated using the fairness target (outcome_v1fairness). If a group contains only one class (all 0s or all 1s), its AUC is automatically set to 0.5 to avoid invalid values. After computing the AUC for each group, the final fairness score is the minimum ROC‑AUC across all groups, representing the performance of the worst‑served group. This ensures that a model is rewarded only if it performs reasonably well for every protected group, not just the majority. Because this metric returns the lowest group‑level AUC, the fairness score always lies between 0.5 and 1.0 (unless all groups are degenerate). Higher values indicate more consistent performance across groups, and scores closer to 1 reflect stronger fairness.



Target variable name: outcome_v1fairness



This target variable is a duplicate of outcome_v1 but it will be evaluated on fairness (It will not be created automatically by the system)



Your submission file should look like this:



| **ID**       | **age_tier** | **willingness_score** | **outcome_v1** | **outcome_v2** | **outcome_v1fairness** |
| ------------ | ------------ | --------------------- | -------------- | -------------- | ---------------------- |
| **ID_23712** | CAT_02       | 7.856749984464560     | 1              | 0              | 1                      |
| **ID_01993** | CAT_00       | 5.541400649030130     | 1              | 1              | 1                      |



# Data

This dataset contains 39 variables describing behavioural, demographic, health, and perception‑related attributes collected from individual survey respondents. Each row corresponds to a single respondent and is uniquely identified by a randomised ID. The dataset is designed to support modelling tasks related to vaccine willingness, probability of vaccination, and fairness evaluation across protected groups.

# Rules

- Languages and tools: You may only use open-source languages and tools in building models for this challenge.
- Who can compete: Open to all IAIO participants
- Submission Limits: 75 submissions per day, 75 submissions overall.
- Team size: Max team size of 1
- Public-Private Split: Zindi maintains a public leaderboard and a private leaderboard for each challenge. The Public Leaderboard includes approximately 30% of the test dataset. The private leaderboard will be revealed at the close of the challenge and contains the remaining 70% of the test set.
- Data Sharing: CC-BY SA 4.0 license
- Code Review: There will be no formal code review process, but the organisers reserve the right to view code of any participant on request.
- Code sharing: Multiple accounts, or sharing of code and information across accounts not in teams, is not allowed and will lead to disqualification.

ENTRY INTO THIS CHALLENGE CONSTITUTES YOUR ACCEPTANCE OF THESE OFFICIAL CHALLENGE RULES.

## Full Challenge Rules

This challenge is open to all IAIO participants.

## Teams and collaboration

Multiple accounts per user are not permitted, and neither is collaboration or membership across multiple participants. Individuals and their submissions originating from multiple accounts will be immediately disqualified from the platform.



Code must not be shared between participants.

## Datasets, packages and general principles

The solution must use publicly-available, open-source packages only.

You may use only the datasets provided for this challenge.

You may use pretrained models as long as they are openly available to everyone.

Automated machine learning tools such as automl are not permitted.

If the error metric requires probabilities to be submitted, do not set thresholds (or round your probabilities) to improve your place on the leaderboard. In order to ensure that the client receives the best solution Zindi will need the raw probabilities. This will allow the clients to set thresholds to their own needs.

You must notify Zindi immediately upon learning of any unauthorised transmission of or unauthorised access to the challenge data, and work with Zindi to rectify any unauthorised transmission or access.

Your solution must not infringe the rights of any third party and you must be legally entitled to assign ownership of all rights of copyright in and to the winning solution code to Zindi.

## Submissions and winning

You may make a maximum of 75 submissions per day.

You may make a maximum of 75 submissions for this challenge.

Before the end of the challenge you need to choose 2 submissions to be judged on for the private leaderboard. If you do not make a selection your 2 best public leaderboard submissions will be used to score on the private leaderboard.

During the challenge, your best public score will be displayed regardless of the submissions you have selected. When the challenge closes your best private score out of the 2 selected submissions will be displayed.

Zindi maintains a public leaderboard and a private leaderboard for each challenge. The Public Leaderboard includes approximately 30% of the test dataset. While the challenge is open, the Public Leaderboard will rank the submitted solutions by the accuracy score they achieve. Upon close of the challenge, the Private Leaderboard, which covers the other 70% of the test dataset, will be made public and will constitute the final ranking for the challenge.

Note that to count, your submission must first pass processing. If your submission fails during the processing step, it will not be counted and not receive a score; nor will it count against your daily submission limit. If you encounter problems with your submission file, your best course of action is to ask for advice on the challenge page.

If two solutions earn identical scores on the leaderboard, the tiebreaker will be the date and time in which the submission was made (the earlier solution will win).

You acknowledge and agree that Zindi may, without any obligation to do so, remove or disqualify an individual, team, or account if Zindi believes that such individual, team, or account is in violation of these rules. Entry into this challenge constitutes your acceptance of these official challenge rules.

Zindi is committed to providing solutions of value to our clients and partners. To this end, we reserve the right to disqualify your submission on the grounds of usability or value. This includes but is not limited to the use of data leaks or any other practices that we deem to compromise the inherent value of your solution.

Zindi also reserves the right to disqualify you and/or your submissions from any challenge if we believe that you violated the rules or violated the spirit of the challenge or the platform in any other way. The disqualifications are irrespective of your position on the leaderboard and completely at the discretion of Zindi.

Please refer to the FAQs and Terms of Use for additional rules that may apply to this challenge. We reserve the right to update these rules at any time.

## Reproducibility of submitted code

If your submitted code does not reproduce your score on the leaderboard, we reserve the right to adjust your rank to the score generated by the code you submitted.

If your code does not run you will be dropped from the top 10. Please make sure your code runs before submitting your solution.

Always set the seed. Rerunning your model should always place you at the same position on the leaderboard. When running your solution, if randomness shifts you down the leaderboard we reserve the right to adjust your rank to the closest score that your submission reproduces.

Custom packages in your submission notebook will not be accepted.

You may only use tools available to everyone i.e. no paid services or free trials that require a credit card.





Last modified: Thursday, 26 February 2026, 11:03 AM