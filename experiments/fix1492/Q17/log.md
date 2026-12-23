# Q17: log

## Item 1, the definition (written before the code)
The mediator m is the response of the mediator model, a quantity of its own, whatever its spelling. b is the change of the outcome model's linear predictor for one unit more of m with the treatment and every covariate of the two models held; c is the change for one unit more of the treatment with m and the covariates held; a the same in the mediator model.
1. A column of the outcome model *contains m* when, the columns of the data that m does not read held, it is a function of m alone: every term that reads M for a mediator M or log(M); X:I(M - pre) or I((M - pre) * W) for I(M - pre), but neither M nor pre. In numbers: its gradient in the columns that m reads is parallel to that of m in every row. The offset is a column with the coefficient 1. These columns change with m: in proportion, they are counted in b; as another function of m, the caller decides (as in 1.49.1); by an amount that depends on another variable, an interaction, refused.
2. All other columns are covariates. They are held, and m changes alone: b is its coefficient, as for a column of the data with the numbers of m. This is well defined where
   a. the covariates are functions of what the mediator model holds (the same covariates in both models, whatever m is made of): a*b + c is then the coefficient of the treatment without m, an identity of least squares; or
   b. some change of the data moves m and leaves the other columns of the outcome model as they are, unless one of these is m and what the mediator model holds (M beside I(M - pre), with pre in the mediator model: with M held or with pre held, two answers).
   Otherwise (that case, and I(w / h^2) beside w and h that the mediator model lacks) an error that says so.
3. A covariate that interacts one of m's own columns with something m does not read (M:G, X:M beside I(M - pre)) leaves open whether that column is held. It is where the mediator model reads it. If not, it is an error for the columns in which m increases (M of M - pre: the change through M is the usual question), and a covariate for the others (pre:G).
4. c: the columns that contain m are held (treatment pre, mediator I(M - pre): c is the coefficient of pre). With m a column of the data nothing is changed: all others that read the treatment count.
5. simSlopes, johnsonNeyman: the same for the predictor, with the moderator held and no second model.
6. Nothing is evaluated at invented values of the moderator, and only the columns that count are looked at.

What this changes against Q13: there, two spellings of one space of functions had one answer, so that Y ~ X + I(M - pre) + M gave the value of Y ~ X + I(M - pre) + pre. These are two questions (M held, or pre held); renaming the variables turns the first into O1's I(pre - M) + pre, for which the value of the coefficient is right. Both cannot hold. The tests of Q13 for exactly these spellings are therefore changed to the coefficient itself (1.49.1's value, and that of the column D = M - pre).

### In order
- First draft: 2b also asked that the columns of the mediator model stay. That refused bmi ~ X + w with Y ~ X + bmi + h and the like, which 1.49.1, mid and the column all answer alike; narrowed to the case with two answers.
