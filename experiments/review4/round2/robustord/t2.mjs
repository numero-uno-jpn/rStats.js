import * as N from '../lib/new.mjs';
const y=[2.8649944514844066,-1.5844456566437497,2.9645095494391462,4.902423168027899,1.023306355330141,4.504777348953714,1.4289590580504576,3.8078366740144696,3.1961039934298974,2.9129079642808953],g=["a","a","a","b","a","b","b","a","a","b"];
for(const t of [.3,.7]){const f=N.rq('y ~ g',{y,g},{tau:t});for(const l of [.1,.3,.5,.6,.7,.75,.8,.85,.9])console.log(t,l,N.qt((1+l)/2,8),N.rqSummary(f,{se:'rank',level:l}).coefficients[1].lower,N.rqSummary(f,{se:'rank',level:l}).coefficients[1].upper)}
